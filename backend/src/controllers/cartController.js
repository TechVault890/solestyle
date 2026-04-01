const { pool } = require('../config/database');

const getCartId = async (userId, sessionId) => {
    if (userId) {
        const [cart] = await pool.query('SELECT cart_id FROM cart WHERE user_id = ?', [userId]);
        if (cart.length === 0) {
            const [newCart] = await pool.query('INSERT INTO cart (user_id) VALUES (?)', [userId]);
            return newCart.insertId;
        }
        return cart[0].cart_id;
    } else if (sessionId) {
        const [cart] = await pool.query('SELECT cart_id FROM cart WHERE session_id = ?', [sessionId]);
        if (cart.length === 0) {
            const [newCart] = await pool.query('INSERT INTO cart (session_id) VALUES (?)', [sessionId]);
            return newCart.insertId;
        }
        return cart[0].cart_id;
    }
    throw new Error('No user or session');
};

exports.getCart = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const sessionId = req.headers['x-session-id'];
        const cartId = await getCartId(userId, sessionId);
        const [items] = await pool.query(`
            SELECT ci.cart_item_id, ci.variant_id, ci.quantity,
                   pv.price, pv.size, pv.color,
                   p.name as product_name,
                   (SELECT image_path FROM product_images WHERE variant_id = pv.variant_id AND is_primary = 1 LIMIT 1) as image_path
            FROM cart_items ci
            JOIN product_variants pv ON ci.variant_id = pv.variant_id
            JOIN products p ON pv.product_id = p.product_id
            WHERE ci.cart_id = ?
        `, [cartId]);
        res.json({ status: 'success', data: { items, cart_id: cartId } });
    } catch (error) {
        console.error('Get cart error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch cart' });
    }
};

exports.addToCart = async (req, res) => {
    try {
        const { variant_id, quantity } = req.body;
        const userId = req.user?.user_id;
        const sessionId = req.headers['x-session-id'];

        console.log('addToCart - userId:', userId, 'variant_id:', variant_id, 'quantity:', quantity);

        // 1. Get or create cart ID
        let cartId;
        try {
            cartId = await getCartId(userId, sessionId);
            console.log('addToCart - cartId:', cartId);
        } catch (err) {
            console.error('getCartId error:', err);
            return res.status(500).json({ status: 'error', message: 'Failed to get cart' });
        }

        // 2. Check stock
        const [stock] = await pool.query('SELECT quantity FROM product_variants WHERE variant_id = ?', [variant_id]);
        if (stock.length === 0) {
            console.error('Variant not found:', variant_id);
            return res.status(400).json({ status: 'error', message: 'Variant not found' });
        }
        if (stock[0].quantity < quantity) {
            return res.status(400).json({ status: 'error', message: 'Insufficient stock' });
        }

        // 3. Insert or update cart item
        try {
            await pool.query(
                `INSERT INTO cart_items (cart_id, variant_id, quantity)
                 VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
                [cartId, variant_id, quantity]
            );
        } catch (err) {
            console.error('Insert/update cart item error:', err);
            return res.status(500).json({ status: 'error', message: 'Failed to update cart' });
        }

        // 4. Return updated cart
        const [items] = await pool.query(`
            SELECT ci.cart_item_id, ci.variant_id, ci.quantity,
                   pv.price, pv.size, pv.color,
                   p.name as product_name,
                   (SELECT image_path FROM product_images WHERE variant_id = pv.variant_id AND is_primary = 1 LIMIT 1) as image_path
            FROM cart_items ci
            JOIN product_variants pv ON ci.variant_id = pv.variant_id
            JOIN products p ON pv.product_id = p.product_id
            WHERE ci.cart_id = ?
        `, [cartId]);

        res.json({ status: 'success', data: { items } });
    } catch (error) {
        console.error('Unexpected error in addToCart:', error);
        res.status(500).json({ status: 'error', message: 'Internal server error' });
    }
};

exports.updateCartItem = async (req, res) => {
    try {
        const { itemId } = req.params;
        const { quantity } = req.body;
        if (quantity <= 0) {
            await pool.query('DELETE FROM cart_items WHERE cart_item_id = ?', [itemId]);
        } else {
            await pool.query('UPDATE cart_items SET quantity = ? WHERE cart_item_id = ?', [quantity, itemId]);
        }
        res.json({ status: 'success', message: 'Cart updated' });
    } catch (error) {
        console.error('Update cart error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to update cart' });
    }
};

exports.removeCartItem = async (req, res) => {
    try {
        const { itemId } = req.params;
        await pool.query('DELETE FROM cart_items WHERE cart_item_id = ?', [itemId]);
        res.json({ status: 'success', message: 'Item removed' });
    } catch (error) {
        console.error('Remove cart error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to remove item' });
    }
};

exports.clearCart = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const sessionId = req.headers['x-session-id'];
        const cartId = await getCartId(userId, sessionId);
        await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
        res.json({ status: 'success', message: 'Cart cleared' });
    } catch (error) {
        console.error('Clear cart error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to clear cart' });
    }
};
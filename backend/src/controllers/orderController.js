const { pool } = require('../config/database');

// Helper to get cartId (used in createOrder)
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

// Create order (for logged in users)
exports.createOrder = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const { shipping_address_id, billing_address_id, payment_method, coupon_code } = req.body;
        const cartId = await getCartId(userId, req.headers['x-session-id']);

        // Get cart items with variant details
        const [items] = await pool.query(`
            SELECT ci.*, pv.price, pv.sku
            FROM cart_items ci
            JOIN product_variants pv ON ci.variant_id = pv.variant_id
            WHERE ci.cart_id = ?
        `, [cartId]);

        if (items.length === 0) {
            return res.status(400).json({ status: 'error', message: 'Cart is empty' });
        }

        // Calculate subtotal
        let subtotal = 0;
        for (const item of items) {
            subtotal += item.price * item.quantity;
        }

        // Apply coupon if any
        let discountAmount = 0;
        if (coupon_code) {
            const [coupons] = await pool.query(
                `SELECT * FROM coupons
                 WHERE code = ? AND is_active = 1
                   AND NOW() BETWEEN valid_from AND valid_until
                   AND (usage_limit IS NULL OR used_count < usage_limit)
                   AND (min_order_amount IS NULL OR min_order_amount <= ?)`,
                [coupon_code, subtotal]
            );
            if (coupons.length > 0) {
                const coupon = coupons[0];
                if (coupon.type === 'percentage') {
                    discountAmount = (subtotal * coupon.value) / 100;
                    if (coupon.max_discount_amount && discountAmount > coupon.max_discount_amount) {
                        discountAmount = coupon.max_discount_amount;
                    }
                } else {
                    discountAmount = coupon.value;
                }
                // Update coupon usage count
                await pool.query(
                    'UPDATE coupons SET used_count = used_count + 1 WHERE coupon_id = ?',
                    [coupon.coupon_id]
                );
            }
        }

        const tax = (subtotal - discountAmount) * 0.1; // 10% tax
        const total = subtotal - discountAmount + tax;
        const orderNumber = 'ORD-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

        // Insert order
        const [orderResult] = await pool.query(
            `INSERT INTO orders (order_number, user_id, subtotal, discount_amount, tax_amount, total_amount, coupon_code, shipping_address_id, billing_address_id, status, payment_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending')`,
            [orderNumber, userId, subtotal, discountAmount, tax, total, coupon_code, shipping_address_id, billing_address_id]
        );
        const orderId = orderResult.insertId;

        // Insert order items and update stock
        for (const item of items) {
            await pool.query(
                `INSERT INTO order_items (order_id, variant_id, quantity, unit_price, total_price)
                 VALUES (?, ?, ?, ?, ?)`,
                [orderId, item.variant_id, item.quantity, item.price, item.price * item.quantity]
            );
            // Update stock (reserve)
            await pool.query(
                `UPDATE product_variants SET quantity = quantity - ?, reserved_quantity = reserved_quantity + ?
                 WHERE variant_id = ? AND quantity >= ?`,
                [item.quantity, item.quantity, item.variant_id, item.quantity]
            );
        }

        // Clear cart
        await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

        // Notify all admins
        const [admins] = await pool.query(
            'SELECT user_id FROM users WHERE role = "admin"'
        );
        for (const admin of admins) {
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, message, link)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    admin.user_id,
                    'order',
                    'New Order Placed',
                    `Order #${orderNumber} has been placed. Total: $${total.toFixed(2)}`,
                    `/admin/orders/${orderId}`
                ]
            );
        }

        res.status(201).json({
            status: 'success',
            data: { order_id: orderId, order_number: orderNumber }
        });
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to create order' });
    }
};

// Get orders for the logged‑in user
exports.getUserOrders = async (req, res) => {
    try {
        const userId = req.user.user_id;
        const [orders] = await pool.query(
            `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC`,
            [userId]
        );
        res.json({ status: 'success', data: { orders } });
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch orders' });
    }
};

// Get single order by ID for the logged‑in user (must own the order)
exports.getUserOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.user_id;
        const [orders] = await pool.query(
            `SELECT o.*, u.email as user_email, u.first_name, u.last_name, u.phone
             FROM orders o
             LEFT JOIN users u ON o.user_id = u.user_id
             WHERE o.order_id = ? AND o.user_id = ?`,
            [id, userId]
        );
        if (orders.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Order not found' });
        }
        const order = orders[0];

        const [items] = await pool.query(`
            SELECT oi.*, pv.size, pv.color, p.name as product_name,
                   pi.image_path as product_image
            FROM order_items oi
            JOIN product_variants pv ON oi.variant_id = pv.variant_id
            JOIN products p ON pv.product_id = p.product_id
            LEFT JOIN product_images pi ON pv.variant_id = pi.variant_id AND pi.is_primary = 1
            WHERE oi.order_id = ?
        `, [id]);

        const [addresses] = await pool.query(
            `SELECT * FROM addresses WHERE address_id IN (?, ?)`,
            [order.shipping_address_id, order.billing_address_id]
        );

        order.items = items;
        order.shipping_address = addresses.find(a => a.address_id === order.shipping_address_id);
        order.billing_address = addresses.find(a => a.address_id === order.billing_address_id);

        res.json({ status: 'success', data: { order } });
    } catch (error) {
        console.error('Get user order error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch order' });
    }
};

// ----- ADMIN ONLY -----
// Get all orders (admin)
exports.getAllOrders = async (req, res) => {
    try {
        const [orders] = await pool.query(
            `SELECT o.*, u.email as user_email
             FROM orders o
             LEFT JOIN users u ON o.user_id = u.user_id
             ORDER BY o.created_at DESC`
        );
        res.json({ status: 'success', data: { orders } });
    } catch (error) {
        console.error('Get all orders error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch orders' });
    }
};

// Get order by ID for admin (no user restriction)
exports.getOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        const [orders] = await pool.query(
            `SELECT o.*, u.email as user_email, u.first_name, u.last_name, u.phone
             FROM orders o
             LEFT JOIN users u ON o.user_id = u.user_id
             WHERE o.order_id = ?`,
            [id]
        );
        if (orders.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Order not found' });
        }
        const order = orders[0];

        const [items] = await pool.query(`
            SELECT oi.*, pv.size, pv.color, p.name as product_name,
                   pi.image_path as product_image
            FROM order_items oi
            JOIN product_variants pv ON oi.variant_id = pv.variant_id
            JOIN products p ON pv.product_id = p.product_id
            LEFT JOIN product_images pi ON pv.variant_id = pi.variant_id AND pi.is_primary = 1
            WHERE oi.order_id = ?
        `, [id]);

        const [addresses] = await pool.query(
            `SELECT * FROM addresses WHERE address_id IN (?, ?)`,
            [order.shipping_address_id, order.billing_address_id]
        );

        order.items = items;
        order.shipping_address = addresses.find(a => a.address_id === order.shipping_address_id);
        order.billing_address = addresses.find(a => a.address_id === order.billing_address_id);

        res.json({ status: 'success', data: { order } });
    } catch (error) {
        console.error('Get order details error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch order' });
    }
};

// Update order status (admin)
exports.updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const allowedStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ status: 'error', message: 'Invalid status' });
        }

        await pool.query(
            'UPDATE orders SET status = ? WHERE order_id = ?',
            [status, id]
        );

        const [order] = await pool.query('SELECT user_id, order_number FROM orders WHERE order_id = ?', [id]);
        if (order[0] && order[0].user_id) {
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, message, link)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    order[0].user_id,
                    'order',
                    'Order Status Updated',
                    `Your order #${order[0].order_number} status changed to ${status}`,
                    `/orders/${id}`
                ]
            );
        }

        res.json({ status: 'success', message: 'Order status updated' });
    } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to update order' });
    }
};
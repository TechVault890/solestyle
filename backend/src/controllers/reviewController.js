const { pool } = require('../config/database');

exports.addReview = async (req, res) => {
    try {
        const { product_id } = req.params;
        const { rating, title, comment } = req.body;
        const user_id = req.user.user_id;

        const [purchased] = await pool.query(
            `SELECT 1 FROM orders o
             JOIN order_items oi ON o.order_id = oi.order_id
             JOIN product_variants pv ON oi.variant_id = pv.variant_id
             WHERE o.user_id = ? AND pv.product_id = ? AND o.status IN ('delivered', 'shipped')
             LIMIT 1`,
            [user_id, product_id]
        );
        const is_verified_purchase = purchased.length > 0;

        const [existing] = await pool.query(
            'SELECT review_id FROM reviews WHERE user_id = ? AND product_id = ?',
            [user_id, product_id]
        );
        if (existing.length > 0) {
            return res.status(400).json({ status: 'error', message: 'You already reviewed this product' });
        }

        await pool.query(
            `INSERT INTO reviews (product_id, user_id, rating, title, comment, is_verified_purchase, is_approved)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [product_id, user_id, rating, title, comment, is_verified_purchase, 0]
        );

        res.status(201).json({ status: 'success', message: 'Review submitted for approval' });
    } catch (error) {
        console.error('Add review error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to submit review' });
    }
};

exports.getProductReviews = async (req, res) => {
    try {
        const { product_id } = req.params;
        const [reviews] = await pool.query(
            `SELECT r.*, u.first_name, u.last_name
             FROM reviews r
             JOIN users u ON r.user_id = u.user_id
             WHERE r.product_id = ? AND r.is_approved = 1
             ORDER BY r.created_at DESC`,
            [product_id]
        );
        res.json({ status: 'success', data: reviews });
    } catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch reviews' });
    }
};

exports.getAllReviews = async (req, res) => {
    try {
        const [reviews] = await pool.query(
            `SELECT r.*, u.first_name, u.last_name, p.name as product_name
             FROM reviews r
             JOIN users u ON r.user_id = u.user_id
             JOIN products p ON r.product_id = p.product_id
             ORDER BY r.created_at DESC`
        );
        res.json({ status: 'success', data: reviews });
    } catch (error) {
        console.error('Get all reviews error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch reviews' });
    }
};

exports.approveReview = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('UPDATE reviews SET is_approved = 1 WHERE review_id = ?', [id]);
        res.json({ status: 'success', message: 'Review approved' });
    } catch (error) {
        console.error('Approve review error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to approve review' });
    }
};

exports.deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM reviews WHERE review_id = ?', [id]);
        res.json({ status: 'success', message: 'Review deleted' });
    } catch (error) {
        console.error('Delete review error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to delete review' });
    }
};
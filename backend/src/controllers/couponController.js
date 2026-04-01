const { pool } = require('../config/database');

exports.validateCoupon = async (req, res) => {
    try {
        const { code, subtotal } = req.query;
        const [coupons] = await pool.query(
            `SELECT * FROM coupons
             WHERE code = ? AND is_active = 1
               AND NOW() BETWEEN valid_from AND valid_until
               AND (usage_limit IS NULL OR used_count < usage_limit)
               AND (min_order_amount IS NULL OR min_order_amount <= ?)`,
            [code, subtotal]
        );
        if (coupons.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Invalid or expired coupon' });
        }
        const coupon = coupons[0];
        let discountAmount = 0;
        if (coupon.type === 'percentage') {
            discountAmount = (subtotal * coupon.value) / 100;
            if (coupon.max_discount_amount && discountAmount > coupon.max_discount_amount) {
                discountAmount = coupon.max_discount_amount;
            }
        } else {
            discountAmount = coupon.value;
        }
        res.json({ status: 'success', data: { coupon, discountAmount } });
    } catch (error) {
        console.error('Validate coupon error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to validate coupon' });
    }
};
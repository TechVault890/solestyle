const express = require('express');
const { protect, adminOnly } = require('../middleware/auth');
const { pool } = require('../config/database');

const router = express.Router();

router.get('/', protect, adminOnly, async (req, res) => {
    try {
        const [notifications] = await pool.query(
            'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
            [req.user.user_id]
        );
        res.json({ status: 'success', data: notifications });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch notifications' });
    }
});

router.get('/unread-count', protect, adminOnly, async (req, res) => {
    try {
        const [result] = await pool.query(
            'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
            [req.user.user_id]
        );
        res.json({ status: 'success', data: { count: result[0].count } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to get count' });
    }
});

router.put('/:id/read', protect, adminOnly, async (req, res) => {
    try {
        await pool.query(
            'UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND user_id = ?',
            [req.params.id, req.user.user_id]
        );
        res.json({ status: 'success', message: 'Marked as read' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update' });
    }
});

module.exports = router;
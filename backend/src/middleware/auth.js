const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
        return res.status(401).json({ status: 'error', message: 'Not authorized, no token' });
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const [users] = await pool.query(
            'SELECT user_id, email, first_name, last_name, role FROM users WHERE user_id = ? AND is_active = 1',
            [decoded.user_id]
        );
        if (users.length === 0) {
            return res.status(401).json({ status: 'error', message: 'User not found or inactive' });
        }
        req.user = users[0];
        next();
    } catch (error) {
        return res.status(401).json({ status: 'error', message: 'Not authorized, token failed' });
    }
};

const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ status: 'error', message: 'Not authorized as admin' });
    }
};

module.exports = { protect, adminOnly };
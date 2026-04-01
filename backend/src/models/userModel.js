const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

class UserModel {
    static async create(userData) {
        const { email, password, first_name, last_name, phone } = userData;
        const hashedPassword = await bcrypt.hash(password, 12);
        const [result] = await pool.query(
            `INSERT INTO users (email, password_hash, first_name, last_name, phone)
             VALUES (?, ?, ?, ?, ?)`,
            [email, hashedPassword, first_name, last_name, phone]
        );
        return result.insertId;
    }

    static async findByEmail(email) {
        const [rows] = await pool.query(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
        return rows[0];
    }

    static async findById(userId) {
        const [rows] = await pool.query(
            `SELECT user_id, email, first_name, last_name, phone, role,
                    email_verified, is_active, created_at
             FROM users WHERE user_id = ?`,
            [userId]
        );
        return rows[0];
    }

    static async updateProfile(userId, data) {
        const [result] = await pool.query(
            `UPDATE users SET first_name = ?, last_name = ?, phone = ?
             WHERE user_id = ?`,
            [data.first_name, data.last_name, data.phone, userId]
        );
        return result.affectedRows;
    }

    static async changePassword(userId, newPassword) {
        const hashedPassword = await bcrypt.hash(newPassword, 12);
        const [result] = await pool.query(
            'UPDATE users SET password_hash = ? WHERE user_id = ?',
            [hashedPassword, userId]
        );
        return result.affectedRows;
    }
}

module.exports = UserModel;
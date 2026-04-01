const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');
const { validationResult } = require('express-validator');
const { pool } = require('../config/database');

const generateToken = (userId) => {
    return jwt.sign({ user_id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });
};

const register = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                status: 'error',
                errors: errors.array()
            });
        }
        const { email, password, first_name, last_name, phone } = req.body;
        const existingUser = await UserModel.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({
                status: 'error',
                message: 'Email already registered'
            });
        }
        const userId = await UserModel.create({
            email,
            password,
            first_name,
            last_name,
            phone
        });
        const user = await UserModel.findById(userId);
        const token = generateToken(userId);
        res.status(201).json({
            status: 'success',
            data: { user, token },
            message: 'Registration successful'
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Server error during registration'
        });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await UserModel.findByEmail(email);
        if (!user) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password'
            });
        }
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password'
            });
        }
        if (!user.is_active) {
            return res.status(401).json({
                status: 'error',
                message: 'Account is deactivated'
            });
        }
        const token = generateToken(user.user_id);
        await pool.query('UPDATE users SET last_login = NOW() WHERE user_id = ?', [user.user_id]);
        delete user.password_hash;
        res.json({
            status: 'success',
            data: { user, token }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Server error during login'
        });
    }
};

const getProfile = async (req, res) => {
    try {
        const user = await UserModel.findById(req.user.user_id);
        res.json({
            status: 'success',
            data: { user }
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Server error'
        });
    }
};

// NEW: Update user profile
const updateProfile = async (req, res) => {
    try {
        const { first_name, last_name, phone } = req.body;
        const userId = req.user.user_id;
        await UserModel.updateProfile(userId, { first_name, last_name, phone });
        const updatedUser = await UserModel.findById(userId);
        res.json({ status: 'success', data: { user: updatedUser } });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ status: 'error', message: 'Failed to update profile' });
    }
};

module.exports = { register, login, getProfile, updateProfile };
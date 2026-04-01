const express = require('express');
const {
    createOrder,
    getUserOrders,
    getUserOrderById,
    getAllOrders,
    getOrderById,
    updateOrderStatus
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// User routes
router.post('/', protect, createOrder);
router.get('/', protect, getUserOrders);
router.get('/user/:id', protect, getUserOrderById);

// Admin routes
router.get('/all', protect, adminOnly, getAllOrders);
router.get('/:id', protect, adminOnly, getOrderById);
router.put('/:id/status', protect, adminOnly, updateOrderStatus);

module.exports = router;
const express = require('express');
const { addReview, getProductReviews, getAllReviews, approveReview, deleteReview } = require('../controllers/reviewController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Public
router.get('/product/:product_id', getProductReviews);

// Authenticated users
router.post('/product/:product_id', protect, addReview);

// Admin only
router.get('/all', protect, adminOnly, getAllReviews);
router.put('/:id/approve', protect, adminOnly, approveReview);
router.delete('/:id', protect, adminOnly, deleteReview);

module.exports = router;   // ✅ must be router, not { router }
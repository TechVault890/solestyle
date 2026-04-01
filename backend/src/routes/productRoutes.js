const express = require('express');
const productController = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/auth');
const { uploadMultiple, optimizeImage } = require('../middleware/upload');

const router = express.Router();

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Admin routes (protected)
router.post('/', protect, adminOnly, productController.createProduct);
router.put('/:id', protect, adminOnly, productController.updateProduct);
router.delete('/:id', protect, adminOnly, productController.deleteProduct);
router.put('/inventory/:variant_id', protect, adminOnly, productController.updateInventory);

module.exports = router;
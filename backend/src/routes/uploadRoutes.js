const express = require('express');
const { uploadMultiple, optimizeImage } = require('../middleware/upload');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, adminOnly, uploadMultiple, async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ status: 'error', message: 'No files uploaded' });
        }

        const paths = req.files.map(file => `/uploads/${file.filename}`);
        res.json({
            status: 'success',
            data: { paths },
            message: 'Images uploaded successfully'
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ status: 'error', message: 'Upload failed' });
    }
});

module.exports = router;
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

// Ensure upload directories exist
const uploadDir = process.env.UPLOAD_PATH || 'C:/xampp/htdocs/solestyle/backend/uploads';
const productDir = path.join(uploadDir, 'products');
const reviewDir = path.join(uploadDir, 'reviews');

[uploadDir, productDir, reviewDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        if (req.baseUrl.includes('products')) {
            cb(null, productDir);
        } else if (req.baseUrl.includes('reviews')) {
            cb(null, reviewDir);
        } else {
            cb(null, uploadDir);
        }
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, `img-${uniqueSuffix}${ext}`);
    }
});

// File filter for JPG only
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only .jpg files are allowed!'), false);
    }
};

// Create multer upload instance
const upload = multer({
    storage: storage,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB
    },
    fileFilter: fileFilter
});

// Image optimization middleware
const optimizeImage = async (req, res, next) => {
    if (!req.file) return next();
    try {
        const inputPath = req.file.path;
        const outputPath = inputPath.replace(/\.jpg$/i, '-optimized.jpg');
        await sharp(inputPath)
            .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 80, progressive: true })
            .toFile(outputPath);
        // Replace original with optimized version
        fs.unlinkSync(inputPath);
        fs.renameSync(outputPath, inputPath);
        next();
    } catch (error) {
        console.error('Image optimization error:', error);
        next();
    }
};

// Multiple images upload
const uploadMultiple = upload.array('images', 10);
const uploadSingle = upload.single('image');

module.exports = { upload, uploadMultiple, uploadSingle, optimizeImage };
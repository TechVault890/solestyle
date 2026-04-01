-- ============================================
-- Database: solestyle
-- Created for Sole Style E-commerce
-- ============================================

CREATE DATABASE IF NOT EXISTS solestyle;
USE solestyle;

-- 1. Users Table
CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    role ENUM('user', 'admin', 'staff') DEFAULT 'user',
    email_verified BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255),
    reset_token VARCHAR(255),
    reset_token_expires DATETIME,
    is_active BOOLEAN DEFAULT TRUE,
    last_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- 2. Addresses Table
CREATE TABLE addresses (
    address_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    address_type ENUM('shipping', 'billing') DEFAULT 'shipping',
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    address_line1 VARCHAR(255) NOT NULL,
    address_line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    country VARCHAR(100) NOT NULL DEFAULT 'USA',
    phone VARCHAR(20),
    is_default BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_user (user_id)
);

-- 3. Categories Table
CREATE TABLE categories (
    category_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    parent_id INT DEFAULT NULL,
    image_url VARCHAR(255),
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(category_id) ON DELETE SET NULL,
    INDEX idx_parent (parent_id),
    INDEX idx_active (is_active)
);

-- 4. Brands Table
CREATE TABLE brands (
    brand_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Products Table
CREATE TABLE products (
    product_id INT PRIMARY KEY AUTO_INCREMENT,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    description TEXT,
    category_id INT,
    brand_id INT,
    gender ENUM('men', 'women', 'kids', 'unisex') DEFAULT 'unisex',
    is_featured BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL,
    FOREIGN KEY (brand_id) REFERENCES brands(brand_id) ON DELETE SET NULL,
    INDEX idx_category (category_id),
    INDEX idx_brand (brand_id),
    INDEX idx_active (is_active),
    INDEX idx_featured (is_featured)
);

-- 6. Product Variants (Size & Color)
CREATE TABLE product_variants (
    variant_id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    size VARCHAR(10) NOT NULL,
    color VARCHAR(50) NOT NULL,
    color_code VARCHAR(7),
    price DECIMAL(10, 2) NOT NULL,
    sale_price DECIMAL(10, 2),
    quantity INT NOT NULL DEFAULT 0,
    reserved_quantity INT DEFAULT 0,
    sku VARCHAR(50) UNIQUE NOT NULL,
    weight_grams INT,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    UNIQUE KEY unique_variant (product_id, size, color),
    INDEX idx_product (product_id),
    INDEX idx_size (size),
    INDEX idx_color (color),
    INDEX idx_active (is_active)
);

-- 7. Product Images (Stored Locally)
CREATE TABLE product_images (
    image_id INT PRIMARY KEY AUTO_INCREMENT,
    variant_id INT NOT NULL,
    image_path VARCHAR(500) NOT NULL,  -- Relative path like "/uploads/products/image.jpg"
    alt_text VARCHAR(255),
    is_primary BOOLEAN DEFAULT FALSE,
    display_order INT DEFAULT 0,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE,
    INDEX idx_variant (variant_id),
    INDEX idx_primary (is_primary)
);

-- 8. Cart Table
CREATE TABLE cart (
    cart_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    session_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user (user_id),
    INDEX idx_session (session_id)
);

-- 9. Cart Items
CREATE TABLE cart_items (
    cart_item_id INT PRIMARY KEY AUTO_INCREMENT,
    cart_id INT NOT NULL,
    variant_id INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cart_id) REFERENCES cart(cart_id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE,
    UNIQUE KEY unique_cart_variant (cart_id, variant_id),
    INDEX idx_cart (cart_id)
);

-- 10. Orders Table
CREATE TABLE orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    user_id INT,
    guest_email VARCHAR(100),
    status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded') DEFAULT 'pending',
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    subtotal DECIMAL(10, 2) NOT NULL,
    discount_amount DECIMAL(10, 2) DEFAULT 0,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    coupon_code VARCHAR(50),
    notes TEXT,
    shipping_address_id INT,
    billing_address_id INT,
    tracking_number VARCHAR(100),
    carrier VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
    FOREIGN KEY (shipping_address_id) REFERENCES addresses(address_id),
    FOREIGN KEY (billing_address_id) REFERENCES addresses(address_id),
    INDEX idx_user (user_id),
    INDEX idx_status (status),
    INDEX idx_created (created_at),
    INDEX idx_order_number (order_number)
);

-- 11. Order Items
CREATE TABLE order_items (
    order_item_id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    variant_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id),
    INDEX idx_order (order_id)
);

-- 12. Reviews Table
CREATE TABLE reviews (
    review_id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    order_id INT,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title VARCHAR(200),
    comment TEXT,
    images JSON,  -- Store array of image paths
    is_verified_purchase BOOLEAN DEFAULT FALSE,
    is_approved BOOLEAN DEFAULT FALSE,
    helpful_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE SET NULL,
    INDEX idx_product (product_id),
    INDEX idx_user (user_id),
    INDEX idx_approved (is_approved)
);

-- 13. Coupons Table
CREATE TABLE coupons (
    coupon_id INT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(50) UNIQUE NOT NULL,
    type ENUM('percentage', 'fixed') NOT NULL,
    value DECIMAL(10, 2) NOT NULL,
    min_order_amount DECIMAL(10, 2),
    max_discount_amount DECIMAL(10, 2),
    usage_limit INT,
    used_count INT DEFAULT 0,
    valid_from DATETIME NOT NULL,
    valid_until DATETIME NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_code (code),
    INDEX idx_valid (valid_from, valid_until)
);

-- 14. Wishlist
CREATE TABLE wishlist (
    wishlist_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    variant_id INT NOT NULL,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE,
    UNIQUE KEY unique_wishlist (user_id, variant_id),
    INDEX idx_user (user_id)
);

-- 15. Notifications
CREATE TABLE notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type ENUM('order', 'payment', 'shipping', 'promotion') NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    link VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_user (user_id, is_read)
);

-- 16. Activity Logs
CREATE TABLE activity_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    details JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user (user_id),
    INDEX idx_created (created_at)
);

-- ============================================
-- Sample Data
-- ============================================

-- Insert sample categories
INSERT INTO categories (name, slug, description, display_order) VALUES
('Men', 'men', 'Footwear for men', 1),
('Women', 'women', 'Footwear for women', 2),
('Kids', 'kids', 'Footwear for children', 3),
('Sports', 'sports', 'Athletic shoes', 4),
('Casual', 'casual', 'Everyday comfort', 5);

-- Insert sample brands
INSERT INTO brands (name, slug, description) VALUES
('Nike', 'nike', 'Just Do It'),
('Adidas', 'adidas', 'Impossible is Nothing'),
('Puma', 'puma', 'Forever Faster'),
('New Balance', 'new-balance', 'Endorsed by No One');

-- Insert sample products (will need variants)
INSERT INTO products (sku, name, slug, description, category_id, brand_id, gender, is_featured) VALUES
('NIKE-AIR-001', 'Nike Air Max 90', 'nike-air-max-90', 'Classic style with visible Air cushioning.', 1, 1, 'men', 1),
('ADIDAS-ULTR-001', 'Adidas Ultraboost 22', 'adidas-ultraboost-22', 'Responsive Boost midsole for energy return.', 4, 2, 'men', 1),
('PUMA-SUED-001', 'Puma Suede Classic', 'puma-suede-classic', 'Iconic suede sneaker.', 5, 3, 'unisex', 0),
('NB-574-001', 'New Balance 574', 'new-balance-574', 'Versatile heritage style.', 5, 4, 'unisex', 0);

-- Insert product variants (example for Nike Air Max 90)
INSERT INTO product_variants (product_id, size, color, color_code, price, sale_price, quantity, sku) VALUES
(1, '8', 'Black', '#000000', 120.00, 99.99, 25, 'NIKE-AIR-001-BLK-8'),
(1, '9', 'Black', '#000000', 120.00, 99.99, 20, 'NIKE-AIR-001-BLK-9'),
(1, '10', 'Black', '#000000', 120.00, 99.99, 15, 'NIKE-AIR-001-BLK-10'),
(1, '8', 'White', '#FFFFFF', 120.00, NULL, 10, 'NIKE-AIR-001-WHT-8'),
(1, '9', 'White', '#FFFFFF', 120.00, NULL, 12, 'NIKE-AIR-001-WHT-9'),
(1, '10', 'White', '#FFFFFF', 120.00, NULL, 8, 'NIKE-AIR-001-WHT-10');

-- Variants for Adidas Ultraboost
INSERT INTO product_variants (product_id, size, color, color_code, price, sale_price, quantity, sku) VALUES
(2, '8', 'Core Black', '#000000', 180.00, 159.99, 30, 'ADIDAS-ULTR-001-BLK-8'),
(2, '9', 'Core Black', '#000000', 180.00, 159.99, 28, 'ADIDAS-ULTR-001-BLK-9'),
(2, '10', 'Core Black', '#000000', 180.00, 159.99, 22, 'ADIDAS-ULTR-001-BLK-10');

-- Insert sample images (placeholder paths)
INSERT INTO product_images (variant_id, image_path, is_primary) VALUES
(1, '/uploads/products/nike-air-max-90-black-1.jpg', 1),
(2, '/uploads/products/nike-air-max-90-black-1.jpg', 1),
(3, '/uploads/products/nike-air-max-90-black-1.jpg', 1),
(4, '/uploads/products/nike-air-max-90-white-1.jpg', 1),
(5, '/uploads/products/nike-air-max-90-white-1.jpg', 1),
(6, '/uploads/products/nike-air-max-90-white-1.jpg', 1),
(7, '/uploads/products/adidas-ultraboost-black-1.jpg', 1),
(8, '/uploads/products/adidas-ultraboost-black-1.jpg', 1),
(9, '/uploads/products/adidas-ultraboost-black-1.jpg', 1);

-- ============================================
-- Admin User
-- ============================================
-- IMPORTANT: Replace 'your_hashed_password' with a bcrypt hash of 'Admin@123'
-- To generate a hash, run this Node.js snippet:
--   const bcrypt = require('bcryptjs');
--   const hash = bcrypt.hashSync('Admin@123', 12);
--   console.log(hash);
-- Then copy the hash into the password_hash field below.
INSERT INTO users (email, password_hash, first_name, last_name, role, email_verified)
VALUES ('admin@solestyle.com', 'your_hashed_password_here', 'Admin', 'User', 'admin', TRUE);

-- Optional: insert a sample coupon
INSERT INTO coupons (code, type, value, min_order_amount, valid_from, valid_until) VALUES
('WELCOME10', 'percentage', 10.00, 50.00, NOW(), DATE_ADD(NOW(), INTERVAL 1 YEAR));

-- Optional: insert a sample notification template (not needed for start)
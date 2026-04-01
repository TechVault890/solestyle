const { pool } = require('../config/database');

const productController = {
    // ----- PUBLIC METHODS -----
    async getAllProducts(req, res) {
        try {
            const {
                page = 1,
                limit = 20,
                category,
                brand,
                gender,
                age_group,
                sort = 'newest',
                search,
                min_price,
                max_price,
                size,
                color
            } = req.query;
            const offset = (page - 1) * limit;

            // Base query with min_price subquery
            let query = `
                SELECT p.*, c.name as category_name, b.name as brand_name,
                       (SELECT MIN(price) FROM product_variants WHERE product_id = p.product_id) as min_price,
                       (SELECT MAX(price) FROM product_variants WHERE product_id = p.product_id) as max_price,
                       (SELECT image_path FROM product_images pi
                        JOIN product_variants pv ON pi.variant_id = pv.variant_id
                        WHERE pv.product_id = p.product_id AND pi.is_primary = 1 LIMIT 1) as primary_image
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.category_id
                LEFT JOIN brands b ON p.brand_id = b.brand_id
                WHERE p.is_active = 1
            `;
            const params = [];

            if (category) {
                query += ` AND p.category_id = ?`;
                params.push(category);
            }
            if (brand) {
                query += ` AND p.brand_id = ?`;
                params.push(brand);
            }
            if (gender) {
                query += ` AND p.gender = ?`;
                params.push(gender);
            }
            if (age_group) {
                query += ` AND p.age_group = ?`;
                params.push(age_group);
            }
            if (search) {
                query += ` AND (p.name LIKE ? OR p.description LIKE ?)`;
                params.push(`%${search}%`, `%${search}%`);
            }
            if (min_price || max_price) {
                query += ` AND EXISTS (
                    SELECT 1 FROM product_variants
                    WHERE product_id = p.product_id
                    AND price BETWEEN COALESCE(?, 0) AND COALESCE(?, 999999)
                )`;
                params.push(min_price || 0, max_price || 999999);
            }
            if (size) {
                query += ` AND EXISTS (
                    SELECT 1 FROM product_variants
                    WHERE product_id = p.product_id AND size = ?
                )`;
                params.push(size);
            }
            if (color) {
                query += ` AND EXISTS (
                    SELECT 1 FROM product_variants
                    WHERE product_id = p.product_id AND color = ?
                )`;
                params.push(color);
            }

            // Sorting
            let orderBy = '';
            switch (sort) {
                case 'price_asc':
                    orderBy = 'ORDER BY min_price ASC';
                    break;
                case 'price_desc':
                    orderBy = 'ORDER BY min_price DESC';
                    break;
                case 'name_asc':
                    orderBy = 'ORDER BY p.name ASC';
                    break;
                case 'newest':
                default:
                    orderBy = 'ORDER BY p.created_at DESC';
            }
            query += ` ${orderBy} LIMIT ? OFFSET ?`;
            params.push(parseInt(limit), offset);

            const [products] = await pool.query(query, params);

            // Get total count (without sorting)
            const [countResult] = await pool.query(
                'SELECT COUNT(*) as total FROM products p WHERE p.is_active = 1'
            );

            res.json({
                status: 'success',
                data: {
                    products,
                    pagination: {
                        current_page: parseInt(page),
                        total_pages: Math.ceil(countResult[0].total / limit),
                        total_items: countResult[0].total,
                        items_per_page: parseInt(limit)
                    }
                }
            });
        } catch (error) {
            console.error('Get products error:', error);
            res.status(500).json({ status: 'error', message: 'Failed to fetch products' });
        }
    },

    async getProductById(req, res) {
        try {
            const { id } = req.params;
            const [products] = await pool.query(
                `SELECT p.*, c.name as category_name, c.category_id,
                        b.name as brand_name, b.brand_id
                 FROM products p
                 LEFT JOIN categories c ON p.category_id = c.category_id
                 LEFT JOIN brands b ON p.brand_id = b.brand_id
                 WHERE p.product_id = ? AND p.is_active = 1`,
                [id]
            );
            if (products.length === 0) {
                return res.status(404).json({ status: 'error', message: 'Product not found' });
            }
            const product = products[0];

            // Fetch variants
            const [variants] = await pool.query(
                `SELECT * FROM product_variants
                 WHERE product_id = ? AND is_active = 1
                 ORDER BY price ASC`,
                [id]
            );

            // For each variant, fetch its images
            for (let variant of variants) {
                const [images] = await pool.query(
                    `SELECT image_id, image_path, is_primary, display_order
                     FROM product_images
                     WHERE variant_id = ?
                     ORDER BY display_order ASC, is_primary DESC`,
                    [variant.variant_id]
                );
                variant.images = images;
            }

            product.variants = variants;

            // Get reviews summary
            const [reviews] = await pool.query(
                `SELECT AVG(rating) as avg_rating, COUNT(*) as total_reviews
                 FROM reviews
                 WHERE product_id = ? AND is_approved = 1`,
                [id]
            );
            product.reviews_summary = reviews[0];

            res.json({ status: 'success', data: { product } });
        } catch (error) {
            console.error('Get product error:', error);
            res.status(500).json({ status: 'error', message: 'Failed to fetch product' });
        }
    },

    // ----- ADMIN METHODS -----
    async createProduct(req, res) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            const { sku, name, description, category_id, brand_id, gender, variants } = req.body;
            const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            const [productResult] = await connection.query(
                `INSERT INTO products (sku, name, slug, description, category_id, brand_id, gender)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [sku, name, slug, description, category_id, brand_id, gender]
            );
            const productId = productResult.insertId;

            for (const variant of variants) {
                const variantSku = `${sku}-${variant.color}-${variant.size}`;
                const [variantResult] = await connection.query(
                    `INSERT INTO product_variants
                     (product_id, size, color, color_code, price, sale_price, quantity, sku)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [productId, variant.size, variant.color, variant.color_code,
                     variant.price, variant.sale_price, variant.quantity, variantSku]
                );
                if (variant.images && variant.images.length > 0) {
                    for (let i = 0; i < variant.images.length; i++) {
                        await connection.query(
                            `INSERT INTO product_images (variant_id, image_path, is_primary, display_order)
                             VALUES (?, ?, ?, ?)`,
                            [variantResult.insertId, variant.images[i], i === 0, i]
                        );
                    }
                }
            }
            await connection.commit();
            res.status(201).json({ status: 'success', data: { product_id: productId }, message: 'Product created successfully' });
        } catch (error) {
            await connection.rollback();
            console.error('Create product error:', error);
            res.status(500).json({ status: 'error', message: 'Failed to create product' });
        } finally {
            connection.release();
        }
    },

    async updateProduct(req, res) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            const { id } = req.params;
            const { name, description, category_id, brand_id, gender, variants } = req.body;

            // Update product details
            const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            await connection.query(
                `UPDATE products SET name = ?, slug = ?, description = ?, category_id = ?, brand_id = ?, gender = ?
                 WHERE product_id = ?`,
                [name, slug, description, category_id, brand_id, gender, id]
            );

            // Get existing variants
            const [existingVariants] = await connection.query(
                'SELECT variant_id FROM product_variants WHERE product_id = ?',
                [id]
            );
            const existingIds = existingVariants.map(v => v.variant_id);
            const newIds = [];

            // Process each variant from request
            for (const variant of variants) {
                if (variant.variant_id) {
                    // Update existing variant
                    await connection.query(
                        `UPDATE product_variants SET size = ?, color = ?, color_code = ?, price = ?, sale_price = ?, quantity = ?, sku = ?
                         WHERE variant_id = ?`,
                        [variant.size, variant.color, variant.color_code, variant.price, variant.sale_price, variant.quantity,
                         variant.sku || `${skuPrefix || ''}${variant.color}-${variant.size}`, variant.variant_id]
                    );
                    newIds.push(variant.variant_id);
                    // Handle images: delete old and insert new if provided
                    if (variant.images && variant.images.length > 0) {
                        await connection.query('DELETE FROM product_images WHERE variant_id = ?', [variant.variant_id]);
                        for (let i = 0; i < variant.images.length; i++) {
                            await connection.query(
                                `INSERT INTO product_images (variant_id, image_path, is_primary, display_order)
                                 VALUES (?, ?, ?, ?)`,
                                [variant.variant_id, variant.images[i], i === 0, i]
                            );
                        }
                    }
                } else {
                    // Insert new variant
                    const variantSku = `${skuPrefix}-${variant.color}-${variant.size}`;
                    const [variantResult] = await connection.query(
                        `INSERT INTO product_variants (product_id, size, color, color_code, price, sale_price, quantity, sku)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                        [id, variant.size, variant.color, variant.color_code, variant.price, variant.sale_price, variant.quantity, variantSku]
                    );
                    newIds.push(variantResult.insertId);
                    if (variant.images && variant.images.length > 0) {
                        for (let i = 0; i < variant.images.length; i++) {
                            await connection.query(
                                `INSERT INTO product_images (variant_id, image_path, is_primary, display_order)
                                 VALUES (?, ?, ?, ?)`,
                                [variantResult.insertId, variant.images[i], i === 0, i]
                            );
                        }
                    }
                }
            }

            // Delete variants that are no longer present (and their images)
            const toDelete = existingIds.filter(id => !newIds.includes(id));
            for (const vid of toDelete) {
                // Check if variant is referenced in orders
                const [orderItems] = await connection.query(
                    'SELECT 1 FROM order_items WHERE variant_id = ? LIMIT 1',
                    [vid]
                );
                if (orderItems.length > 0) {
                    await connection.query('UPDATE product_variants SET is_active = 0 WHERE variant_id = ?', [vid]);
                } else {
                    await connection.query('DELETE FROM product_variants WHERE variant_id = ?', [vid]);
                }
            }

            await connection.commit();
            res.json({ status: 'success', message: 'Product updated successfully' });
        } catch (error) {
            await connection.rollback();
            console.error('Update product error:', error);
            res.status(500).json({ status: 'error', message: 'Failed to update product' });
        } finally {
            connection.release();
        }
    },

    async deleteProduct(req, res) {
        const connection = await pool.getConnection();
        try {
            const { id } = req.params;
            // Check if any order items exist for any variant of this product
            const [orderItems] = await connection.query(
                `SELECT oi.* FROM order_items oi
                 JOIN product_variants pv ON oi.variant_id = pv.variant_id
                 WHERE pv.product_id = ? LIMIT 1`,
                [id]
            );
            if (orderItems.length > 0) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Cannot delete product that has been ordered. Mark as inactive instead.'
                });
            }

            await connection.beginTransaction();
            await connection.query('DELETE FROM products WHERE product_id = ?', [id]);
            await connection.commit();
            res.json({ status: 'success', message: 'Product deleted successfully' });
        } catch (error) {
            await connection.rollback();
            console.error('Delete product error:', error);
            res.status(500).json({ status: 'error', message: 'Failed to delete product' });
        } finally {
            connection.release();
        }
    },

    async updateInventory(req, res) {
        try {
            const { variant_id } = req.params;
            const { quantity, operation = 'set' } = req.body;
            let query, params;
            if (operation === 'add') {
                query = `UPDATE product_variants SET quantity = quantity + ? WHERE variant_id = ?`;
                params = [quantity, variant_id];
            } else if (operation === 'subtract') {
                query = `UPDATE product_variants SET quantity = quantity - ? WHERE variant_id = ? AND quantity >= ?`;
                params = [quantity, variant_id, quantity];
            } else {
                query = `UPDATE product_variants SET quantity = ? WHERE variant_id = ?`;
                params = [quantity, variant_id];
            }
            const [result] = await pool.query(query, params);
            if (result.affectedRows === 0) {
                return res.status(400).json({ status: 'error', message: 'Inventory update failed. Insufficient stock or invalid variant.' });
            }
            const [variant] = await pool.query(
                `SELECT pv.*, p.name as product_name
                 FROM product_variants pv
                 JOIN products p ON pv.product_id = p.product_id
                 WHERE pv.variant_id = ?`,
                [variant_id]
            );
            if (variant[0] && variant[0].quantity < 10) {
                await pool.query(
                    `INSERT INTO activity_logs (action, entity_type, entity_id, details)
                     VALUES (?, ?, ?, ?)`,
                    ['low_stock_alert', 'product_variant', variant_id,
                     JSON.stringify({ product: variant[0].product_name, quantity: variant[0].quantity })]
                );
            }
            res.json({ status: 'success', data: { variant_id, quantity: variant[0]?.quantity || quantity }, message: 'Inventory updated successfully' });
        } catch (error) {
            console.error('Update inventory error:', error);
            res.status(500).json({ status: 'error', message: 'Failed to update inventory' });
        }
    }
};

module.exports = productController;
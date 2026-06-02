const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection
const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
    if (err) {
        console.error('Database connection error:', err);
    } else {
        console.log('Connected to SQLite database');
    }
});

// Helper function to run queries with promises
const dbQuery = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

const dbRun = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, changes: this.changes });
        });
    });
};

const dbGet = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

// ============== CATEGORIES ENDPOINTS ==============

// Get all categories
app.get('/api/v1/categories', async (req, res) => {
    try {
        const { is_active, parent_id } = req.query;
        let sql = `
            SELECT c.*, 
                (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) as product_count
            FROM categories c 
            WHERE 1=1
        `;
        const params = [];

        if (is_active !== undefined) {
            sql += ' AND c.is_active = ?';
            params.push(is_active === 'true' || is_active === '1' ? 1 : 0);
        }
        if (parent_id !== undefined) {
            sql += ' AND c.parent_id = ?';
            params.push(parent_id);
        }

        sql += ' ORDER BY c.sort_order, c.name';

        const categories = await dbQuery(sql, params);
        
        // Build hierarchy
        const categoryMap = {};
        const rootCategories = [];
        
        categories.forEach(cat => {
            cat.children = [];
            categoryMap[cat.id] = cat;
        });
        
        categories.forEach(cat => {
            if (cat.parent_id && categoryMap[cat.parent_id]) {
                categoryMap[cat.parent_id].children.push(cat);
            } else {
                rootCategories.push(cat);
            }
        });

        res.json({
            success: true,
            data: rootCategories,
            pagination: {
                total: categories.length,
                page: 1,
                limit: categories.length,
                pages: 1
            }
        });
    } catch (err) {
        console.error('Error fetching categories:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// Get category by ID
app.get('/api/v1/categories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const category = await dbGet(`
            SELECT c.*,
                (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) as product_count
            FROM categories c 
            WHERE c.id = ?
        `, [id]);

        if (!category) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        // Get children
        const children = await dbQuery('SELECT * FROM categories WHERE parent_id = ? AND is_active = 1', [id]);
        category.children = children;

        res.json({ success: true, data: category });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Create category
app.post('/api/v1/categories', async (req, res) => {
    try {
        const { name, slug, description, image_url, parent_id, sort_order, is_active } = req.body;
        
        if (!name || !slug) {
            return res.status(400).json({ success: false, error: 'Name and slug are required' });
        }

        const result = await dbRun(`
            INSERT INTO categories (name, slug, description, image_url, parent_id, sort_order, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [name, slug, description || null, image_url || null, parent_id || null, sort_order || 0, is_active !== false ? 1 : 0]);

        const category = await dbGet('SELECT * FROM categories WHERE id = ?', [result.id]);
        res.status(201).json({ success: true, data: category });
    } catch (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ success: false, error: 'Category with this slug already exists' });
        }
        res.status(500).json({ success: false, error: err.message });
    }
});

// Update category
app.put('/api/v1/categories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, slug, description, image_url, parent_id, sort_order, is_active } = req.body;

        const category = await dbGet('SELECT * FROM categories WHERE id = ?', [id]);
        if (!category) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        await dbRun(`
            UPDATE categories SET
                name = COALESCE(?, name),
                slug = COALESCE(?, slug),
                description = COALESCE(?, description),
                image_url = COALESCE(?, image_url),
                parent_id = COALESCE(?, parent_id),
                sort_order = COALESCE(?, sort_order),
                is_active = COALESCE(?, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `, [name, slug, description, image_url, parent_id, sort_order, is_active !== undefined ? (is_active ? 1 : 0) : null, id]);

        const updated = await dbGet('SELECT * FROM categories WHERE id = ?', [id]);
        res.json({ success: true, data: updated });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Delete category
app.delete('/api/v1/categories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const category = await dbGet('SELECT * FROM categories WHERE id = ?', [id]);
        if (!category) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        // Check for products in this category
        const productCount = await dbGet('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [id]);
        if (productCount.count > 0) {
            return res.status(400).json({ success: false, error: 'Cannot delete category with existing products' });
        }

        await dbRun('DELETE FROM categories WHERE id = ?', [id]);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// ============== PRODUCTS ENDPOINTS ==============

// Get all products
app.get('/api/v1/products', async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 20, 
            category_id, 
            sort = 'created_at', 
            order = 'desc',
            search,
            is_active,
            is_featured,
            min_price,
            max_price
        } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        let sql = `
            SELECT p.*, c.name as category_name,
                (SELECT AVG(rating) FROM product_reviews WHERE product_id = p.id AND is_approved = 1) as rating,
                (SELECT COUNT(*) FROM product_reviews WHERE product_id = p.id AND is_approved = 1) as reviews_count
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE 1=1
        `;
        const params = [];

        if (category_id) {
            sql += ' AND p.category_id = ?';
            params.push(category_id);
        }
        if (is_active !== undefined) {
            sql += ' AND p.is_active = ?';
            params.push(is_active === 'true' || is_active === '1' ? 1 : 0);
        }
        if (is_featured !== undefined) {
            sql += ' AND p.is_featured = ?';
            params.push(is_featured === 'true' || is_featured === '1' ? 1 : 0);
        }
        if (search) {
            sql += ' AND (p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ?)';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        if (min_price) {
            sql += ' AND p.price >= ?';
            params.push(parseFloat(min_price));
        }
        if (max_price) {
            sql += ' AND p.price <= ?';
            params.push(parseFloat(max_price));
        }

        // Get total count
        const countSql = sql.replace('SELECT p.*, c.name as category_name,\n                (SELECT AVG(rating) FROM product_reviews WHERE product_id = p.id AND is_approved = 1) as rating,\n                (SELECT COUNT(*) FROM product_reviews WHERE product_id = p.id AND is_approved = 1) as reviews_count', 'SELECT COUNT(*) as count');
        const countResult = await dbGet(countSql, params);
        const total = countResult.count;

        // Sorting
        const validSortFields = ['price', 'name', 'created_at', 'stock_quantity', 'rating'];
        const sortField = validSortFields.includes(sort) ? sort : 'created_at';
        const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
        
        sql += ` ORDER BY p.${sortField} ${sortOrder}`;
        sql += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const products = await dbQuery(sql, params);

        // Parse gallery_images JSON
        products.forEach(p => {
            if (p.gallery_images) {
                try {
                    p.gallery_images = JSON.parse(p.gallery_images);
                } catch (e) {
                    p.gallery_images = [];
                }
            } else {
                p.gallery_images = [];
            }
            p.rating = p.rating ? parseFloat(p.rating).toFixed(1) : 0;
        });

        // Get filter options
        const categories = await dbQuery(`
            SELECT c.id, c.name, COUNT(p.id) as count 
            FROM categories c 
            LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1
            GROUP BY c.id
        `);

        const priceRange = await dbGet(`
            SELECT MIN(price) as min_price, MAX(price) as max_price 
            FROM products 
            WHERE is_active = 1
        `);

        res.json({
            success: true,
            data: products,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / parseInt(limit))
            },
            filters: {
                categories,
                price_range: {
                    min: priceRange.min_price || 0,
                    max: priceRange.max_price || 0
                }
            }
        });
    } catch (err) {
        console.error('Error fetching products:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// Get product by ID
app.get('/api/v1/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const product = await dbGet(`
            SELECT p.*, c.name as category_name,
                (SELECT AVG(rating) FROM product_reviews WHERE product_id = p.id AND is_approved = 1) as rating,
                (SELECT COUNT(*) FROM product_reviews WHERE product_id = p.id AND is_approved = 1) as reviews_count
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = ?
        `, [id]);

        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        // Parse gallery_images
        if (product.gallery_images) {
            try {
                product.gallery_images = JSON.parse(product.gallery_images);
            } catch (e) {
                product.gallery_images = [];
            }
        } else {
            product.gallery_images = [];
        }

        // Get specifications
        const specifications = await dbQuery(
            'SELECT spec_name as name, spec_value as value, spec_unit as unit FROM product_specifications WHERE product_id = ?',
            [id]
        );
        product.specifications = specifications;

        res.json({ success: true, data: product });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Create product
app.post('/api/v1/products', async (req, res) => {
    try {
        const {
            sku, name, slug, description, short_description, price, compare_price, cost_price,
            weight, dimensions, category_id, brand, manufacturer, warranty_period, energy_efficiency,
            image_url, gallery_images, is_active, is_featured, stock_quantity, min_stock_level,
            track_stock, specifications
        } = req.body;

        if (!sku || !name || !slug || !price || !category_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'SKU, name, slug, price, and category_id are required' 
            });
        }

        // Check if category exists
        const category = await dbGet('SELECT * FROM categories WHERE id = ?', [category_id]);
        if (!category) {
            return res.status(400).json({ success: false, error: 'Category not found' });
        }

        const result = await dbRun(`
            INSERT INTO products (
                sku, name, slug, description, short_description, price, compare_price, cost_price,
                weight, dimensions, category_id, brand, manufacturer, warranty_period, energy_efficiency,
                image_url, gallery_images, is_active, is_featured, stock_quantity, min_stock_level, track_stock
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            sku, name, slug, description || null, short_description || null, price, compare_price || null,
            cost_price || null, weight || null, dimensions || null, category_id, brand || null,
            manufacturer || null, warranty_period || 24, energy_efficiency || null, image_url || null,
            gallery_images ? JSON.stringify(gallery_images) : null,
            is_active !== false ? 1 : 0, is_featured ? 1 : 0, stock_quantity || 0,
            min_stock_level || 5, track_stock !== false ? 1 : 0
        ]);

        // Insert specifications if provided
        if (specifications && specifications.length > 0) {
            const insertSpec = db.prepare(`
                INSERT INTO product_specifications (product_id, spec_name, spec_value, spec_unit, is_filterable)
                VALUES (?, ?, ?, ?, ?)
            `);
            specifications.forEach(spec => {
                insertSpec.run(result.id, spec.name, spec.value, spec.unit || '', spec.is_filterable ? 1 : 0);
            });
            insertSpec.finalize();
        }

        const product = await dbGet('SELECT * FROM products WHERE id = ?', [result.id]);
        res.status(201).json({ success: true, data: product });
    } catch (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ success: false, error: 'Product with this SKU or slug already exists' });
        }
        res.status(500).json({ success: false, error: err.message });
    }
});

// Update product
app.put('/api/v1/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const product = await dbGet('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        const fields = [];
        const values = [];

        const fieldMappings = {
            sku: 'sku', name: 'name', slug: 'slug', description: 'description',
            short_description: 'short_description', price: 'price', compare_price: 'compare_price',
            cost_price: 'cost_price', weight: 'weight', dimensions: 'dimensions',
            category_id: 'category_id', brand: 'brand', manufacturer: 'manufacturer',
            warranty_period: 'warranty_period', energy_efficiency: 'energy_efficiency',
            image_url: 'image_url', is_active: 'is_active', is_featured: 'is_featured',
            stock_quantity: 'stock_quantity', min_stock_level: 'min_stock_level', track_stock: 'track_stock'
        };

        for (const [key, dbField] of Object.entries(fieldMappings)) {
            if (updates[key] !== undefined) {
                fields.push(`${dbField} = ?`);
                if (key === 'is_active' || key === 'is_featured' || key === 'track_stock') {
                    values.push(updates[key] ? 1 : 0);
                } else {
                    values.push(updates[key]);
                }
            }
        }

        if (updates.gallery_images !== undefined) {
            fields.push('gallery_images = ?');
            values.push(JSON.stringify(updates.gallery_images));
        }

        if (fields.length > 0) {
            fields.push('updated_at = CURRENT_TIMESTAMP');
            values.push(id);
            
            await dbRun(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values);
        }

        // Update specifications if provided
        if (updates.specifications !== undefined) {
            await dbRun('DELETE FROM product_specifications WHERE product_id = ?', [id]);
            if (updates.specifications.length > 0) {
                const insertSpec = db.prepare(`
                    INSERT INTO product_specifications (product_id, spec_name, spec_value, spec_unit, is_filterable)
                    VALUES (?, ?, ?, ?, ?)
                `);
                updates.specifications.forEach(spec => {
                    insertSpec.run(id, spec.name, spec.value, spec.unit || '', spec.is_filterable ? 1 : 0);
                });
                insertSpec.finalize();
            }
        }

        const updated = await dbGet('SELECT * FROM products WHERE id = ?', [id]);
        res.json({ success: true, data: updated });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Delete product
app.delete('/api/v1/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const product = await dbGet('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        await dbRun('DELETE FROM products WHERE id = ?', [id]);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Update stock
app.patch('/api/v1/products/:id/stock', async (req, res) => {
    try {
        const { id } = req.params;
        const { stock_quantity, reason, reference_id, reference_type, created_by } = req.body;

        if (stock_quantity === undefined || stock_quantity < 0) {
            return res.status(400).json({ success: false, error: 'Valid stock_quantity is required' });
        }

        const product = await dbGet('SELECT stock_quantity FROM products WHERE id = ?', [id]);
        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        const previousQuantity = product.stock_quantity;
        const quantityChange = stock_quantity - previousQuantity;

        // Update stock
        await dbRun('UPDATE products SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [stock_quantity, id]);

        // Log inventory change
        await dbRun(`
            INSERT INTO inventory_logs (product_id, quantity_change, previous_quantity, new_quantity, reason, reference_id, reference_type, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, quantityChange, previousQuantity, stock_quantity, reason || 'Stock adjustment', reference_id || null, reference_type || 'manual', created_by || null]);

        res.json({
            success: true,
            data: {
                product_id: parseInt(id),
                previous_quantity: previousQuantity,
                new_quantity: stock_quantity,
                quantity_change: quantityChange,
                reason: reason || 'Stock adjustment',
                reference_id: reference_id || null,
                reference_type: reference_type || 'manual',
                created_at: new Date().toISOString()
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// ============== PRODUCT REVIEWS ENDPOINTS ==============

// Get product reviews
app.get('/api/v1/products/:id/reviews', async (req, res) => {
    try {
        const { id } = req.params;
        const { page = 1, limit = 10, sort = 'created_at', order = 'desc' } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const product = await dbGet('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        const validSortFields = ['created_at', 'rating', 'helpful_count'];
        const sortField = validSortFields.includes(sort) ? sort : 'created_at';
        const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

        const reviews = await dbQuery(`
            SELECT * FROM product_reviews 
            WHERE product_id = ? AND is_approved = 1
            ORDER BY ${sortField} ${sortOrder}
            LIMIT ? OFFSET ?
        `, [id, parseInt(limit), offset]);

        const countResult = await dbGet('SELECT COUNT(*) as count FROM product_reviews WHERE product_id = ? AND is_approved = 1', [id]);
        
        // Get rating distribution
        const distribution = await dbQuery(`
            SELECT rating, COUNT(*) as count 
            FROM product_reviews 
            WHERE product_id = ? AND is_approved = 1
            GROUP BY rating
        `, [id]);

        const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        distribution.forEach(d => {
            ratingDistribution[d.rating] = d.count;
        });

        const summary = await dbGet(`
            SELECT AVG(rating) as average_rating, COUNT(*) as total_reviews
            FROM product_reviews
            WHERE product_id = ? AND is_approved = 1
        `, [id]);

        res.json({
            success: true,
            data: reviews,
            pagination: {
                total: countResult.count,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(countResult.count / parseInt(limit))
            },
            summary: {
                average_rating: summary.average_rating ? parseFloat(summary.average_rating).toFixed(1) : 0,
                rating_distribution: ratingDistribution
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Create product review
app.post('/api/v1/products/:id/reviews', async (req, res) => {
    try {
        const { id } = req.params;
        const { customer_id, rating, title, review_text, is_verified_purchase } = req.body;

        if (!customer_id || !rating || rating < 1 || rating > 5) {
            return res.status(400).json({ success: false, error: 'customer_id and rating (1-5) are required' });
        }

        const product = await dbGet('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        const result = await dbRun(`
            INSERT INTO product_reviews (product_id, customer_id, rating, title, review_text, is_verified_purchase)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [id, customer_id, rating, title || null, review_text || null, is_verified_purchase ? 1 : 0]);

        const review = await dbGet('SELECT * FROM product_reviews WHERE id = ?', [result.id]);
        res.status(201).json({ success: true, data: review });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'products', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, error: 'Endpoint not found' });
});

app.listen(PORT, () => {
    console.log(`Products service running on port ${PORT}`);
});

module.exports = app;

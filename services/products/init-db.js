const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Categories table
    db.run(`
        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(100) NOT NULL,
            slug VARCHAR(100) NOT NULL UNIQUE,
            description TEXT,
            image_url VARCHAR(255),
            parent_id INTEGER NULL,
            sort_order INTEGER DEFAULT 0,
            is_active BOOLEAN DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
        )
    `);

    // Products table
    db.run(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku VARCHAR(50) NOT NULL UNIQUE,
            name VARCHAR(200) NOT NULL,
            slug VARCHAR(200) NOT NULL UNIQUE,
            description TEXT,
            short_description TEXT,
            price DECIMAL(10,2) NOT NULL,
            compare_price DECIMAL(10,2),
            cost_price DECIMAL(10,2),
            weight DECIMAL(8,3),
            dimensions VARCHAR(50),
            category_id INTEGER NOT NULL,
            brand VARCHAR(100),
            manufacturer VARCHAR(100),
            warranty_period INTEGER DEFAULT 24,
            energy_efficiency VARCHAR(10),
            image_url VARCHAR(255),
            gallery_images TEXT,
            is_active BOOLEAN DEFAULT 1,
            is_featured BOOLEAN DEFAULT 0,
            stock_quantity INTEGER DEFAULT 0,
            min_stock_level INTEGER DEFAULT 5,
            track_stock BOOLEAN DEFAULT 1,
            meta_title VARCHAR(200),
            meta_description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id)
        )
    `);

    // Product specifications table
    db.run(`
        CREATE TABLE IF NOT EXISTS product_specifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            spec_name VARCHAR(100) NOT NULL,
            spec_value VARCHAR(200) NOT NULL,
            spec_unit VARCHAR(20),
            is_filterable BOOLEAN DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )
    `);

    // Product reviews table
    db.run(`
        CREATE TABLE IF NOT EXISTS product_reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            customer_id INTEGER NOT NULL,
            rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
            title VARCHAR(200),
            review_text TEXT,
            is_verified_purchase BOOLEAN DEFAULT 0,
            is_approved BOOLEAN DEFAULT 0,
            helpful_count INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )
    `);

    // Inventory logs table
    db.run(`
        CREATE TABLE IF NOT EXISTS inventory_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            quantity_change INTEGER NOT NULL,
            previous_quantity INTEGER NOT NULL,
            new_quantity INTEGER NOT NULL,
            reason VARCHAR(100) NOT NULL,
            reference_id VARCHAR(50),
            reference_type VARCHAR(50),
            created_by INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )
    `);

    // Create indexes
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_specs_product ON product_specifications(product_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id)`);

    // Insert sample categories
    const categories = [
        { name: 'LED лампы', slug: 'led-lamps', description: 'Энергоэффективные LED осветительные решения', sort_order: 1 },
        { name: 'Галогенные лампы', slug: 'halogen-lamps', description: 'Традиционное галогенное освещение', sort_order: 2 },
        { name: 'Энергосберегающие лампы', slug: 'energy-saving', description: 'Компактные люминесцентные лампы', sort_order: 3 },
        { name: 'Умные лампы', slug: 'smart-lamps', description: 'Лампы с WiFi и Bluetooth управлением', sort_order: 4 }
    ];

    const insertCategory = db.prepare(`
        INSERT OR IGNORE INTO categories (name, slug, description, sort_order, is_active) 
        VALUES (?, ?, ?, ?, 1)
    `);

    categories.forEach(cat => {
        insertCategory.run(cat.name, cat.slug, cat.description, cat.sort_order);
    });
    insertCategory.finalize();

    // Insert sample products
    const products = [
        {
            sku: 'LED-PREM-12W-E27',
            name: 'LED лампа Премиум 12W E27',
            slug: 'led-lamp-premium-12w-e27',
            description: 'Высококачественная LED лампа с премиальными характеристиками. Идеальна для жилых и коммерческих помещений.',
            short_description: 'Премиальная LED лампа с высокой яркостью',
            price: 1250.00,
            compare_price: 1500.00,
            cost_price: 850.00,
            weight: 0.085,
            dimensions: '60x110mm',
            category_id: 1,
            brand: 'LightFactory',
            manufacturer: 'LightFactory Premium',
            warranty_period: 24,
            energy_efficiency: 'A++',
            image_url: 'https://example.com/images/led-premium.jpg',
            gallery_images: JSON.stringify(['https://example.com/images/led-premium-1.jpg', 'https://example.com/images/led-premium-2.jpg']),
            stock_quantity: 45,
            is_featured: 1
        },
        {
            sku: 'LED-STD-8W-E27',
            name: 'LED лампа Стандарт 8W E27',
            slug: 'led-lamp-standard-8w-e27',
            description: 'Стандартная LED лампа для повседневного использования',
            short_description: 'Стандартная LED лампа',
            price: 450.00,
            compare_price: 550.00,
            cost_price: 320.00,
            weight: 0.070,
            dimensions: '55x100mm',
            category_id: 1,
            brand: 'LightFactory',
            manufacturer: 'LightFactory Standard',
            warranty_period: 24,
            energy_efficiency: 'A+',
            image_url: 'https://example.com/images/led-standard.jpg',
            gallery_images: JSON.stringify(['https://example.com/images/led-standard-1.jpg']),
            stock_quantity: 120,
            is_featured: 0
        },
        {
            sku: 'HAL-50W-GU10',
            name: 'Галогенная лампа 50W GU10',
            slug: 'halogen-lamp-50w-gu10',
            description: 'Классическая галогенная лампа для точечного освещения',
            short_description: 'Галогенная лампа GU10',
            price: 180.00,
            compare_price: 220.00,
            cost_price: 120.00,
            weight: 0.050,
            dimensions: '50x55mm',
            category_id: 2,
            brand: 'LightFactory',
            manufacturer: 'LightFactory Halogen',
            warranty_period: 12,
            energy_efficiency: 'C',
            image_url: 'https://example.com/images/halogen.jpg',
            gallery_images: JSON.stringify([]),
            stock_quantity: 85,
            is_featured: 0
        }
    ];

    const insertProduct = db.prepare(`
        INSERT OR IGNORE INTO products (
            sku, name, slug, description, short_description, price, compare_price, cost_price,
            weight, dimensions, category_id, brand, manufacturer, warranty_period, energy_efficiency,
            image_url, gallery_images, stock_quantity, is_featured, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    products.forEach(p => {
        insertProduct.run(
            p.sku, p.name, p.slug, p.description, p.short_description,
            p.price, p.compare_price, p.cost_price, p.weight, p.dimensions,
            p.category_id, p.brand, p.manufacturer, p.warranty_period,
            p.energy_efficiency, p.image_url, p.gallery_images, p.stock_quantity, p.is_featured
        );
    });
    insertProduct.finalize();

    // Insert sample specifications
    const specs = [
        { product_id: 1, spec_name: 'Мощность', spec_value: '12', spec_unit: 'Вт', is_filterable: 1 },
        { product_id: 1, spec_name: 'Тип цоколя', spec_value: 'E27', spec_unit: '', is_filterable: 1 },
        { product_id: 1, spec_name: 'Цветовая температура', spec_value: '2700', spec_unit: 'K', is_filterable: 1 },
        { product_id: 1, spec_name: 'Световой поток', spec_value: '1050', spec_unit: 'лм', is_filterable: 0 },
        { product_id: 2, spec_name: 'Мощность', spec_value: '8', spec_unit: 'Вт', is_filterable: 1 },
        { product_id: 2, spec_name: 'Тип цоколя', spec_value: 'E27', spec_unit: '', is_filterable: 1 },
        { product_id: 3, spec_name: 'Мощность', spec_value: '50', spec_unit: 'Вт', is_filterable: 1 },
        { product_id: 3, spec_name: 'Тип цоколя', spec_value: 'GU10', spec_unit: '', is_filterable: 1 }
    ];

    const insertSpec = db.prepare(`
        INSERT OR IGNORE INTO product_specifications (product_id, spec_name, spec_value, spec_unit, is_filterable)
        VALUES (?, ?, ?, ?, ?)
    `);

    specs.forEach(s => {
        insertSpec.run(s.product_id, s.spec_name, s.spec_value, s.spec_unit, s.is_filterable);
    });
    insertSpec.finalize();

    // Insert sample reviews
    const reviews = [
        { product_id: 1, customer_id: 123, rating: 5, title: 'Отличная лампа!', review_text: 'Очень яркая и эффективная. Идеально для гостиной.', is_verified_purchase: 1, is_approved: 1, helpful_count: 12 },
        { product_id: 1, customer_id: 124, rating: 4, title: 'Хорошее качество', review_text: 'Хорошая лампа, работает отлично. Свет приятный и яркий.', is_verified_purchase: 1, is_approved: 1, helpful_count: 8 },
        { product_id: 2, customer_id: 125, rating: 5, title: 'Отличное соотношение цены и качества', review_text: 'Дешево и сердито. Работает уже полгода без проблем.', is_verified_purchase: 1, is_approved: 1, helpful_count: 5 }
    ];

    const insertReview = db.prepare(`
        INSERT OR IGNORE INTO product_reviews (product_id, customer_id, rating, title, review_text, is_verified_purchase, is_approved, helpful_count)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    reviews.forEach(r => {
        insertReview.run(r.product_id, r.customer_id, r.rating, r.title, r.review_text, r.is_verified_purchase, r.is_approved, r.helpful_count);
    });
    insertReview.finalize();

    console.log('Products database initialized successfully!');
});

db.close();

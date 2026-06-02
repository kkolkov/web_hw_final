const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Orders table
    db.run(`
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_number VARCHAR(50) NOT NULL UNIQUE,
            customer_id INTEGER NOT NULL,
            customer_email VARCHAR(255) NOT NULL,
            customer_phone VARCHAR(20),
            customer_first_name VARCHAR(100) NOT NULL,
            customer_last_name VARCHAR(100) NOT NULL,
            order_status VARCHAR(20) DEFAULT 'pending' CHECK (order_status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
            payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
            payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('card', 'cash', 'transfer', 'wallet')),
            currency VARCHAR(3) DEFAULT 'RUB',
            subtotal DECIMAL(10,2) NOT NULL,
            tax_amount DECIMAL(10,2) DEFAULT 0,
            shipping_amount DECIMAL(10,2) DEFAULT 0,
            discount_amount DECIMAL(10,2) DEFAULT 0,
            total_amount DECIMAL(10,2) NOT NULL,
            notes TEXT,
            internal_notes TEXT,
            promo_code VARCHAR(50),
            promo_discount_amount DECIMAL(10,2) DEFAULT 0,
            ip_address VARCHAR(45),
            user_agent TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Order items table
    db.run(`
        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            product_sku VARCHAR(50) NOT NULL,
            product_name VARCHAR(200) NOT NULL,
            product_image VARCHAR(255),
            quantity INTEGER NOT NULL CHECK (quantity > 0),
            unit_price DECIMAL(10,2) NOT NULL,
            total_price DECIMAL(10,2) NOT NULL,
            product_snapshot TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        )
    `);

    // Shipping addresses table
    db.run(`
        CREATE TABLE IF NOT EXISTS shipping_addresses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            address_type VARCHAR(10) DEFAULT 'shipping' CHECK (address_type IN ('shipping', 'billing')),
            first_name VARCHAR(100) NOT NULL,
            last_name VARCHAR(100) NOT NULL,
            company_name VARCHAR(200),
            address_line_1 VARCHAR(255) NOT NULL,
            address_line_2 VARCHAR(255),
            city VARCHAR(100) NOT NULL,
            state_province VARCHAR(100),
            postal_code VARCHAR(20) NOT NULL,
            country VARCHAR(100) NOT NULL,
            country_code VARCHAR(2) NOT NULL,
            phone VARCHAR(20),
            email VARCHAR(255),
            is_default BOOLEAN DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        )
    `);

    // Payments table
    db.run(`
        CREATE TABLE IF NOT EXISTS payments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            payment_id VARCHAR(100) NOT NULL UNIQUE,
            payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('card', 'cash', 'transfer', 'wallet')),
            payment_gateway VARCHAR(50),
            amount DECIMAL(10,2) NOT NULL,
            currency VARCHAR(3) DEFAULT 'RUB',
            status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded')),
            transaction_id VARCHAR(100),
            authorization_code VARCHAR(100),
            gateway_response TEXT,
            failure_reason TEXT,
            refunded_amount DECIMAL(10,2) DEFAULT 0,
            refund_reason TEXT,
            processed_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        )
    `);

    // Shipments table
    db.run(`
        CREATE TABLE IF NOT EXISTS shipments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            shipment_number VARCHAR(50) NOT NULL UNIQUE,
            tracking_number VARCHAR(100),
            carrier VARCHAR(100),
            shipping_method VARCHAR(100),
            status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'in_transit', 'delivered', 'returned')),
            shipped_date TIMESTAMP NULL,
            delivered_date TIMESTAMP NULL,
            estimated_delivery DATE,
            shipping_address TEXT,
            tracking_url VARCHAR(500),
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        )
    `);

    // Order status history table
    db.run(`
        CREATE TABLE IF NOT EXISTS order_status_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            previous_status VARCHAR(20) CHECK (previous_status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
            new_status VARCHAR(20) NOT NULL CHECK (new_status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
            reason VARCHAR(255),
            notes TEXT,
            changed_by INTEGER,
            changed_by_type VARCHAR(10) DEFAULT 'system' CHECK (changed_by_type IN ('system', 'admin', 'customer')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        )
    `);

    // Order notes table
    db.run(`
        CREATE TABLE IF NOT EXISTS order_notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            note_type VARCHAR(10) DEFAULT 'internal' CHECK (note_type IN ('internal', 'customer', 'system')),
            title VARCHAR(255),
            content TEXT NOT NULL,
            is_visible_to_customer BOOLEAN DEFAULT 0,
            created_by INTEGER,
            created_by_type VARCHAR(10) DEFAULT 'admin' CHECK (created_by_type IN ('admin', 'system', 'customer')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        )
    `);

    // Refunds table
    db.run(`
        CREATE TABLE IF NOT EXISTS refunds (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            payment_id INTEGER NOT NULL,
            refund_id VARCHAR(100) NOT NULL UNIQUE,
            amount DECIMAL(10,2) NOT NULL,
            reason VARCHAR(255),
            status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
            refund_method VARCHAR(20) DEFAULT 'original' CHECK (refund_method IN ('original', 'store_credit', 'bank_transfer')),
            processed_by INTEGER,
            processed_at TIMESTAMP NULL,
            gateway_refund_id VARCHAR(100),
            gateway_response TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
            FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
        )
    `);

    // Create indexes
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(created_at)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_status_history_order ON order_status_history(order_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_order_notes_order ON order_notes(order_id)`);

    console.log('Orders database initialized successfully!');
});

db.close();

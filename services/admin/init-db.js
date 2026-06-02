const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
    if (err) {
        console.error('Database connection error:', err);
        process.exit(1);
    } else {
        console.log('Connected to SQLite database');
    }
});

// Helper function to run queries
const runQuery = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, changes: this.changes });
        });
    });
};

// Initialize database schema
async function initDatabase() {
    try {
        console.log('Creating tables...');

        // Drop existing tables if they exist (for clean initialization)
        await runQuery('DROP TABLE IF EXISTS audit_logs');
        await runQuery('DROP TABLE IF EXISTS notifications');
        await runQuery('DROP TABLE IF EXISTS activity_logs');
        await runQuery('DROP TABLE IF EXISTS system_settings');
        await runQuery('DROP TABLE IF EXISTS admin_sessions');
        await runQuery('DROP TABLE IF EXISTS admin_users');
        await runQuery('DROP TABLE IF EXISTS admin_roles');

        // Create admin_roles table
        await runQuery(`
            CREATE TABLE admin_roles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR(50) NOT NULL UNIQUE,
                display_name VARCHAR(100) NOT NULL,
                description TEXT,
                level INTEGER NOT NULL DEFAULT 0,
                permissions JSON,
                is_system BOOLEAN DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create admin_users table
        await runQuery(`
            CREATE TABLE admin_users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username VARCHAR(50) NOT NULL UNIQUE,
                email VARCHAR(255) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                first_name VARCHAR(100) NOT NULL,
                last_name VARCHAR(100) NOT NULL,
                phone VARCHAR(20),
                avatar_url VARCHAR(255),
                role_id INTEGER NOT NULL,
                is_active BOOLEAN DEFAULT 1,
                is_super_admin BOOLEAN DEFAULT 0,
                last_login TIMESTAMP,
                login_attempts INTEGER DEFAULT 0,
                locked_until TIMESTAMP,
                password_changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (role_id) REFERENCES admin_roles(id)
            )
        `);

        // Create admin_sessions table
        await runQuery(`
            CREATE TABLE admin_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                session_token VARCHAR(255) NOT NULL UNIQUE,
                refresh_token VARCHAR(255) NOT NULL UNIQUE,
                ip_address VARCHAR(45) NOT NULL,
                user_agent TEXT,
                is_active BOOLEAN DEFAULT 1,
                expires_at TIMESTAMP NOT NULL,
                last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
            )
        `);

        // Create system_settings table
        await runQuery(`
            CREATE TABLE system_settings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                key_name VARCHAR(100) NOT NULL UNIQUE,
                value TEXT,
                data_type VARCHAR(20) DEFAULT 'string',
                description TEXT,
                category VARCHAR(50) DEFAULT 'general',
                is_public BOOLEAN DEFAULT 0,
                is_editable BOOLEAN DEFAULT 1,
                validation_rules JSON,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create activity_logs table
        await runQuery(`
            CREATE TABLE activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                action VARCHAR(100) NOT NULL,
                resource_type VARCHAR(50) NOT NULL,
                resource_id VARCHAR(50),
                old_values JSON,
                new_values JSON,
                ip_address VARCHAR(45),
                user_agent TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE SET NULL
            )
        `);

        // Create notifications table
        await runQuery(`
            CREATE TABLE notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title VARCHAR(200) NOT NULL,
                message TEXT,
                type VARCHAR(50) DEFAULT 'info',
                is_read BOOLEAN DEFAULT 0,
                link VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                read_at TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
            )
        `);

        // Create audit_logs table
        await runQuery(`
            CREATE TABLE audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                action VARCHAR(100) NOT NULL,
                resource_type VARCHAR(50) NOT NULL,
                resource_id VARCHAR(50),
                old_values JSON,
                new_values JSON,
                ip_address VARCHAR(45),
                user_agent TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE SET NULL
            )
        `);

        console.log('Tables created successfully');

        // Insert default roles
        console.log('Inserting default roles...');
        
        const adminPermissions = JSON.stringify({
            products: { read: true, create: true, update: true, delete: true },
            orders: { read: true, update: true, cancel: true, refund: true },
            users: { read: true, create: true, update: true, delete: true },
            analytics: { read: true, export: true },
            settings: { read: true, update: true }
        });

        const managerPermissions = JSON.stringify({
            products: { read: true, create: true, update: true, delete: false },
            orders: { read: true, update: true, cancel: true, refund: false },
            users: { read: true, create: false, update: false, delete: false },
            analytics: { read: true, export: false },
            settings: { read: true, update: false }
        });

        await runQuery(`
            INSERT INTO admin_roles (name, display_name, description, level, permissions, is_system)
            VALUES (?, ?, ?, ?, ?, ?)
        `, ['super_admin', 'Super Administrator', 'Full access to all system features', 100, adminPermissions, 1]);

        await runQuery(`
            INSERT INTO admin_roles (name, display_name, description, level, permissions, is_system)
            VALUES (?, ?, ?, ?, ?, ?)
        `, ['admin', 'Administrator', 'Administrative access with some restrictions', 80, adminPermissions, 1]);

        await runQuery(`
            INSERT INTO admin_roles (name, display_name, description, level, permissions, is_system)
            VALUES (?, ?, ?, ?, ?, ?)
        `, ['manager', 'Manager', 'Manager with limited access', 50, managerPermissions, 0]);

        console.log('Roles inserted successfully');

        // Insert default admin user
        console.log('Inserting default admin user...');
        
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash('admin', salt);

        await runQuery(`
            INSERT INTO admin_users (username, email, password_hash, first_name, last_name, role_id, is_active, is_super_admin)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, ['admin', 'admin@lightfactory.com', passwordHash, 'Admin', 'User', 1, 1, 1]);

        console.log('Admin user inserted successfully');

        // Insert default system settings
        console.log('Inserting default system settings...');
        
        await runQuery(`
            INSERT INTO system_settings (key_name, value, data_type, description, category, is_public, is_editable)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, ['site_name', 'LightFactory', 'string', 'Site name displayed in the interface', 'general', 1, 1]);

        await runQuery(`
            INSERT INTO system_settings (key_name, value, data_type, description, category, is_public, is_editable)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, ['site_email', 'info@lightfactory.com', 'string', 'Main contact email', 'general', 1, 1]);

        await runQuery(`
            INSERT INTO system_settings (key_name, value, data_type, description, category, is_public, is_editable)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, ['site_phone', '+7 (495) 123-45-67', 'string', 'Main contact phone', 'general', 1, 1]);

        console.log('System settings inserted successfully');

        console.log('Database initialization completed successfully!');
        
        db.close();
        process.exit(0);
    } catch (error) {
        console.error('Error initializing database:', error);
        db.close();
        process.exit(1);
    }
}

initDatabase();
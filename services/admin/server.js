const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3003;
const JWT_SECRET = process.env.JWT_SECRET || 'lightfactory-admin-secret-key-change-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'lightfactory-admin-refresh-secret';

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

// Helper functions for database operations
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

// Helper function to generate JWT tokens
function generateTokens(user) {
    const accessToken = jwt.sign(
        { userId: user.id, username: user.username, role: user.role_name },
        JWT_SECRET,
        { expiresIn: '1h' }
    );
    
    const refreshToken = jwt.sign(
        { userId: user.id },
        JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
    );
    
    return { accessToken, refreshToken };
}

// Helper function to verify JWT token
function verifyToken(token, secret) {
    try {
        return jwt.verify(token, secret);
    } catch (error) {
        return null;
    }
}

// Middleware to authenticate requests
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, error: 'Access token required' });
    }

    const decoded = verifyToken(token, JWT_SECRET);
    if (!decoded) {
        return res.status(403).json({ success: false, error: 'Invalid or expired token' });
    }

    // Check if session is still active
    const session = await dbGet(`
        SELECT * FROM admin_sessions 
        WHERE user_id = ? AND session_token = ? AND is_active = 1 AND expires_at > datetime('now')
    `, [decoded.userId, token]);

    if (!session) {
        return res.status(403).json({ success: false, error: 'Session expired or invalid' });
    }

    // Update last activity
    await dbRun(`
        UPDATE admin_sessions SET last_activity = datetime('now') WHERE id = ?
    `, [session.id]);

    req.user = decoded;
    req.session = session;
    next();
};

// ============== AUTH ENDPOINTS ==============

// Login
app.post('/api/v1/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ 
                success: false, 
                error: 'Username and password are required' 
            });
        }

        const user = await dbGet(`
            SELECT u.*, r.name as role_name, r.display_name as role_display_name, r.permissions
            FROM admin_users u
            JOIN admin_roles r ON u.role_id = r.id
            WHERE u.username = ? AND u.is_active = 1
        `, [username]);

        if (!user) {
            return res.status(401).json({ 
                success: false, 
                error: 'Invalid credentials' 
            });
        }

        // Check if account is locked
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            return res.status(423).json({ 
                success: false, 
                error: 'Account is locked. Try again later.' 
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid) {
            // Increment login attempts
            const loginAttempts = user.login_attempts + 1;
            const updates = { login_attempts };
            
            if (loginAttempts >= 5) {
                updates.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString();
            }

            await dbRun(`
                UPDATE admin_users SET login_attempts = ?, locked_until = ? WHERE id = ?
            `, [updates.login_attempts, updates.locked_until || null, user.id]);

            return res.status(401).json({ 
                success: false, 
                error: 'Invalid credentials' 
            });
        }

        // Reset login attempts on successful login
        await dbRun(`
            UPDATE admin_users SET login_attempts = 0, locked_until = NULL, last_login = datetime('now') WHERE id = ?
        `, [user.id]);

        // Generate tokens
        const tokens = generateTokens(user);

        // Create session
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour
        await dbRun(`
            INSERT INTO admin_sessions (user_id, session_token, refresh_token, ip_address, user_agent, expires_at)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [user.id, tokens.accessToken, tokens.refreshToken, req.ip, req.get('user-agent'), expiresAt]);

        // Log activity
        await dbRun(`
            INSERT INTO activity_logs (user_id, action, resource_type, ip_address, user_agent)
            VALUES (?, 'login', 'auth', ?, ?)
        `, [user.id, req.ip, req.get('user-agent')]);

        res.json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    role: user.role_name,
                    roleDisplayName: user.role_display_name,
                    permissions: user.permissions,
                    isSuperAdmin: user.is_super_admin
                },
                tokens
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Logout
app.post('/api/v1/auth/logout', authenticateToken, async (req, res) => {
    try {
        await dbRun(`
            UPDATE admin_sessions SET is_active = 0 WHERE user_id = ? AND session_token = ?
        `, [req.user.userId, req.headers['authorization'].split(' ')[1]]);

        // Log activity
        await dbRun(`
            INSERT INTO activity_logs (user_id, action, resource_type, ip_address, user_agent)
            VALUES (?, 'logout', 'auth', ?, ?)
        `, [req.user.userId, req.ip, req.get('user-agent')]);

        res.json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Refresh token
app.post('/api/v1/auth/refresh', async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ 
                success: false, 
                error: 'Refresh token is required' 
            });
        }

        const decoded = verifyToken(refreshToken, JWT_REFRESH_SECRET);
        if (!decoded) {
            return res.status(403).json({ 
                success: false, 
                error: 'Invalid or expired refresh token' 
            });
        }

        // Check if session exists
        const session = await dbGet(`
            SELECT * FROM admin_sessions 
            WHERE user_id = ? AND refresh_token = ? AND is_active = 1
        `, [decoded.userId, refreshToken]);

        if (!session) {
            return res.status(403).json({ 
                success: false, 
                error: 'Invalid refresh token' 
            });
        }

        // Get user data
        const user = await dbGet(`
            SELECT u.*, r.name as role_name
            FROM admin_users u
            JOIN admin_roles r ON u.role_id = r.id
            WHERE u.id = ? AND u.is_active = 1
        `, [decoded.userId]);

        if (!user) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        // Generate new tokens
        const tokens = generateTokens(user);

        // Update session
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
        await dbRun(`
            UPDATE admin_sessions SET session_token = ?, refresh_token = ?, expires_at = ? WHERE id = ?
        `, [tokens.accessToken, tokens.refreshToken, expiresAt, session.id]);

        res.json({
            success: true,
            data: { tokens }
        });
    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get current user
app.get('/api/v1/auth/me', authenticateToken, async (req, res) => {
    try {
        const user = await dbGet(`
            SELECT u.*, r.name as role_name, r.display_name as role_display_name, r.permissions
            FROM admin_users u
            JOIN admin_roles r ON u.role_id = r.id
            WHERE u.id = ? AND u.is_active = 1
        `, [req.user.userId]);

        if (!user) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        res.json({
            success: true,
            data: {
                id: user.id,
                username: user.username,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                phone: user.phone,
                avatarUrl: user.avatar_url,
                role: user.role_name,
                roleDisplayName: user.role_display_name,
                permissions: user.permissions,
                isSuperAdmin: user.is_super_admin
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============== USERS ENDPOINTS ==============

// Get all users
app.get('/api/v1/users', authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 20, role_id, is_active } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let sql = `
            SELECT u.*, r.name as role_name, r.display_name as role_display_name
            FROM admin_users u
            JOIN admin_roles r ON u.role_id = r.id
            WHERE 1=1
        `;
        const params = [];

        if (role_id) {
            sql += ' AND u.role_id = ?';
            params.push(role_id);
        }

        if (is_active !== undefined) {
            sql += ' AND u.is_active = ?';
            params.push(is_active === 'true' || is_active === '1' ? 1 : 0);
        }

        sql += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const users = await dbQuery(sql, params);

        // Get total count
        let countSql = 'SELECT COUNT(*) as total FROM admin_users u WHERE 1=1';
        const countParams = [];
        
        if (role_id) {
            countSql += ' AND u.role_id = ?';
            countParams.push(role_id);
        }

        if (is_active !== undefined) {
            countSql += ' AND u.is_active = ?';
            countParams.push(is_active === 'true' || is_active === '1' ? 1 : 0);
        }

        const countResult = await dbGet(countSql, countParams);

        res.json({
            success: true,
            data: users,
            pagination: {
                total: countResult.total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(countResult.total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get user by ID
app.get('/api/v1/users/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const user = await dbGet(`
            SELECT u.*, r.name as role_name, r.display_name as role_display_name, r.permissions
            FROM admin_users u
            JOIN admin_roles r ON u.role_id = r.id
            WHERE u.id = ?
        `, [id]);

        if (!user) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        res.json({ success: true, data: user });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Create user
app.post('/api/v1/users', authenticateToken, async (req, res) => {
    try {
        const { 
            username, email, password, firstName, lastName, phone, 
            avatarUrl, roleId, isSuperAdmin 
        } = req.body;

        if (!username || !email || !password || !firstName || !lastName || !roleId) {
            return res.status(400).json({ 
                success: false, 
                error: 'Username, email, password, firstName, lastName, and roleId are required' 
            });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const result = await dbRun(`
            INSERT INTO admin_users (username, email, password_hash, first_name, last_name, phone, avatar_url, role_id, is_super_admin)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [username, email, passwordHash, firstName, lastName, phone || null, avatarUrl || null, roleId, isSuperAdmin ? 1 : 0]);

        const user = await dbGet(`
            SELECT u.*, r.name as role_name, r.display_name as role_display_name
            FROM admin_users u
            JOIN admin_roles r ON u.role_id = r.id
            WHERE u.id = ?
        `, [result.id]);

        // Log activity
        await dbRun(`
            INSERT INTO activity_logs (user_id, action, resource_type, resource_id, ip_address, user_agent)
            VALUES (?, 'create', 'user', ?, ?, ?)
        `, [req.user.userId, result.id, req.ip, req.get('user-agent')]);

        res.status(201).json({ success: true, data: user });
    } catch (error) {
        if (error.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ 
                success: false, 
                error: 'Username or email already exists' 
            });
        }
        console.error('Create user error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update user
app.put('/api/v1/users/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            email, firstName, lastName, phone, avatarUrl, roleId, isSuperAdmin, isActive 
        } = req.body;

        const user = await dbGet('SELECT * FROM admin_users WHERE id = ?', [id]);
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        await dbRun(`
            UPDATE admin_users SET
                email = COALESCE(?, email),
                first_name = COALESCE(?, first_name),
                last_name = COALESCE(?, last_name),
                phone = COALESCE(?, phone),
                avatar_url = COALESCE(?, avatar_url),
                role_id = COALESCE(?, role_id),
                is_super_admin = COALESCE(?, is_super_admin),
                is_active = COALESCE(?, is_active),
                updated_at = datetime('now')
            WHERE id = ?
        `, [email, firstName, lastName, phone, avatarUrl, roleId, isSuperAdmin, isActive, id]);

        const updated = await dbGet(`
            SELECT u.*, r.name as role_name, r.display_name as role_display_name
            FROM admin_users u
            JOIN admin_roles r ON u.role_id = r.id
            WHERE u.id = ?
        `, [id]);

        // Log activity
        await dbRun(`
            INSERT INTO activity_logs (user_id, action, resource_type, resource_id, ip_address, user_agent)
            VALUES (?, 'update', 'user', ?, ?, ?)
        `, [req.user.userId, id, req.ip, req.get('user-agent')]);

        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete user
app.delete('/api/v1/users/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const user = await dbGet('SELECT * FROM admin_users WHERE id = ?', [id]);
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        // Prevent deletion of self
        if (parseInt(id) === req.user.userId) {
            return res.status(400).json({ 
                success: false, 
                error: 'Cannot delete your own account' 
            });
        }

        await dbRun('DELETE FROM admin_users WHERE id = ?', [id]);

        // Log activity
        await dbRun(`
            INSERT INTO activity_logs (user_id, action, resource_type, resource_id, ip_address, user_agent)
            VALUES (?, 'delete', 'user', ?, ?, ?)
        `, [req.user.userId, id, req.ip, req.get('user-agent')]);

        res.status(204).send();
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============== ROLES ENDPOINTS ==============

// Get all roles
app.get('/api/v1/roles', authenticateToken, async (req, res) => {
    try {
        const roles = await dbQuery('SELECT * FROM admin_roles ORDER BY level DESC, name');
        res.json({ success: true, data: roles });
    } catch (error) {
        console.error('Get roles error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get role by ID
app.get('/api/v1/roles/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const role = await dbGet('SELECT * FROM admin_roles WHERE id = ?', [id]);

        if (!role) {
            return res.status(404).json({ 
                success: false, 
                error: 'Role not found' 
            });
        }

        res.json({ success: true, data: role });
    } catch (error) {
        console.error('Get role error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Create role
app.post('/api/v1/roles', authenticateToken, async (req, res) => {
    try {
        const { name, displayName, description, level, permissions, isSystem } = req.body;

        if (!name || !displayName || !level) {
            return res.status(400).json({ 
                success: false, 
                error: 'Name, displayName, and level are required' 
            });
        }

        const result = await dbRun(`
            INSERT INTO admin_roles (name, display_name, description, level, permissions, is_system)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [name, displayName, description || null, level, JSON.stringify(permissions || {}), isSystem ? 1 : 0]);

        const role = await dbGet('SELECT * FROM admin_roles WHERE id = ?', [result.id]);

        res.status(201).json({ success: true, data: role });
    } catch (error) {
        if (error.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ 
                success: false, 
                error: 'Role with this name already exists' 
            });
        }
        console.error('Create role error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update role
app.put('/api/v1/roles/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, displayName, description, level, permissions } = req.body;

        const role = await dbGet('SELECT * FROM admin_roles WHERE id = ?', [id]);
        if (!role) {
            return res.status(404).json({ 
                success: false, 
                error: 'Role not found' 
            });
        }

        if (role.is_system) {
            return res.status(403).json({ 
                success: false, 
                error: 'Cannot modify system roles' 
            });
        }

        await dbRun(`
            UPDATE admin_roles SET
                name = COALESCE(?, name),
                display_name = COALESCE(?, display_name),
                description = COALESCE(?, description),
                level = COALESCE(?, level),
                permissions = COALESCE(?, permissions),
                updated_at = datetime('now')
            WHERE id = ?
        `, [name, displayName, description, level, JSON.stringify(permissions || {}), id]);

        const updated = await dbGet('SELECT * FROM admin_roles WHERE id = ?', [id]);
        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Update role error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete role
app.delete('/api/v1/roles/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const role = await dbGet('SELECT * FROM admin_roles WHERE id = ?', [id]);
        if (!role) {
            return res.status(404).json({ 
                success: false, 
                error: 'Role not found' 
            });
        }

        if (role.is_system) {
            return res.status(403).json({ 
                success: false, 
                error: 'Cannot delete system roles' 
            });
        }

        // Check for users with this role
        const userCount = await dbGet('SELECT COUNT(*) as count FROM admin_users WHERE role_id = ?', [id]);
        if (userCount.count > 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'Cannot delete role with existing users' 
            });
        }

        await dbRun('DELETE FROM admin_roles WHERE id = ?', [id]);
        res.status(204).send();
    } catch (error) {
        console.error('Delete role error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============== SETTINGS ENDPOINTS ==============

// Get all settings
app.get('/api/v1/settings', authenticateToken, async (req, res) => {
    try {
        const { category } = req.query;
        
        let sql = 'SELECT * FROM system_settings WHERE 1=1';
        const params = [];

        if (category) {
            sql += ' AND category = ?';
            params.push(category);
        }

        sql += ' ORDER BY category, key_name';

        const settings = await dbQuery(sql, params);
        res.json({ success: true, data: settings });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get setting by key
app.get('/api/v1/settings/:key', async (req, res) => {
    try {
        const { key } = req.params;
        const setting = await dbGet('SELECT * FROM system_settings WHERE key_name = ?', [key]);

        if (!setting) {
            return res.status(404).json({ 
                success: false, 
                error: 'Setting not found' 
            });
        }

        // Check if setting is public
        if (!setting.is_public) {
            return res.status(403).json({ 
                success: false, 
                error: 'Setting is not public' 
            });
        }

        res.json({ success: true, data: setting });
    } catch (error) {
        console.error('Get setting error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update setting
app.put('/api/v1/settings/:key', authenticateToken, async (req, res) => {
    try {
        const { key } = req.params;
        const { value, data_type, description, category, is_public, is_editable, validation_rules } = req.body;

        const setting = await dbGet('SELECT * FROM system_settings WHERE key_name = ?', [key]);
        if (!setting) {
            return res.status(404).json({ 
                success: false, 
                error: 'Setting not found' 
            });
        }

        if (!setting.is_editable) {
            return res.status(403).json({ 
                success: false, 
                error: 'Setting is not editable' 
            });
        }

        await dbRun(`
            UPDATE system_settings SET
                value = COALESCE(?, value),
                data_type = COALESCE(?, data_type),
                description = COALESCE(?, description),
                category = COALESCE(?, category),
                is_public = COALESCE(?, is_public),
                is_editable = COALESCE(?, is_editable),
                validation_rules = COALESCE(?, validation_rules),
                updated_at = datetime('now')
            WHERE key_name = ?
        `, [value, data_type, description, category, is_public, is_editable, JSON.stringify(validation_rules || {}), key]);

        const updated = await dbGet('SELECT * FROM system_settings WHERE key_name = ?', [key]);
        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Update setting error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============== ACTIVITY LOGS ENDPOINTS ==============

// Get activity logs
app.get('/api/v1/activity-logs', authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 50, user_id, action, resource_type } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let sql = `
            SELECT l.*, u.username, u.first_name, u.last_name
            FROM activity_logs l
            LEFT JOIN admin_users u ON l.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (user_id) {
            sql += ' AND l.user_id = ?';
            params.push(user_id);
        }

        if (action) {
            sql += ' AND l.action = ?';
            params.push(action);
        }

        if (resource_type) {
            sql += ' AND l.resource_type = ?';
            params.push(resource_type);
        }

        sql += ' ORDER BY l.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const logs = await dbQuery(sql, params);

        // Get total count
        let countSql = 'SELECT COUNT(*) as total FROM activity_logs l WHERE 1=1';
        const countParams = [];
        
        if (user_id) {
            countSql += ' AND l.user_id = ?';
            countParams.push(user_id);
        }

        if (action) {
            countSql += ' AND l.action = ?';
            countParams.push(action);
        }

        if (resource_type) {
            countSql += ' AND l.resource_type = ?';
            countParams.push(resource_type);
        }

        const countResult = await dbGet(countSql, countParams);

        res.json({
            success: true,
            data: logs,
            pagination: {
                total: countResult.total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(countResult.total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get activity logs error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============== HEALTH CHECK ==============

app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        service: 'admin-service',
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Admin service running on port ${PORT}`);
});
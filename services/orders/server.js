const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3002;
const PRODUCTS_SERVICE_URL = process.env.PRODUCTS_SERVICE_URL || 'http://localhost:3001';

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

// Helper function to generate order number
function generateOrderNumber(id) {
    return `ORD-${String(id).padStart(5, '0')}`;
}

// Helper function to generate payment ID
function generatePaymentId(id) {
    return `PAY-${String(id).padStart(5, '0')}`;
}

// Helper function to generate shipment number
function generateShipmentNumber(id) {
    return `SHP-${String(id).padStart(5, '0')}`;
}

// Helper function to generate refund ID
function generateRefundId(id) {
    return `REF-${String(id).padStart(5, '0')}`;
}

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

// Helper function to log order status change
async function logOrderStatusChange(orderId, previousStatus, newStatus, reason, notes, changedBy, changedByType = 'system') {
    return await dbRun(`
        INSERT INTO order_status_history (order_id, previous_status, new_status, reason, notes, changed_by, changed_by_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [orderId, previousStatus, newStatus, reason || null, notes || null, changedBy || null, changedByType]);
}

// ============== ORDERS ENDPOINTS ==============

// Create order
app.post('/api/v1/orders', async (req, res) => {
    try {
        const {
            customer_id, customer_email, customer_phone, customer_first_name, customer_last_name,
            payment_method, currency = 'RUB', items, shipping_address, billing_address,
            shipping_method, promo_code, notes
        } = req.body;

        // Validation
        if (!customer_id || !customer_email || !customer_first_name || !customer_last_name || !payment_method) {
            return res.status(400).json({ 
                success: false, 
                error: 'Required fields: customer_id, customer_email, customer_first_name, customer_last_name, payment_method' 
            });
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, error: 'Items array is required and cannot be empty' });
        }

        // Calculate totals
        let subtotal = 0;
        const orderItems = [];

        for (const item of items) {
            if (!item.product_id || !item.quantity || item.quantity <= 0) {
                return res.status(400).json({ success: false, error: 'Each item must have product_id and valid quantity' });
            }

            // Get product info from products service
            try {
                const productResponse = await axios.get(`${PRODUCTS_SERVICE_URL}/api/v1/products/${item.product_id}`);
                const product = productResponse.data.data;

                if (!product.is_active) {
                    return res.status(400).json({ success: false, error: `Product ${product.name} is not available` });
                }

                if (product.stock_quantity < item.quantity) {
                    return res.status(400).json({ success: false, error: `Insufficient stock for product ${product.name}` });
                }

                const unitPrice = item.unit_price || product.price;
                const totalPrice = unitPrice * item.quantity;
                subtotal += totalPrice;

                orderItems.push({
                    product_id: item.product_id,
                    product_sku: product.sku,
                    product_name: product.name,
                    product_image: product.image_url,
                    quantity: item.quantity,
                    unit_price: unitPrice,
                    total_price: totalPrice,
                    product_snapshot: JSON.stringify({
                        name: product.name,
                        sku: product.sku,
                        price: product.price,
                        image_url: product.image_url
                    })
                });
            } catch (err) {
                console.error(`Error fetching product ${item.product_id}:`, err.message);
                return res.status(400).json({ success: false, error: `Product with ID ${item.product_id} not found` });
            }
        }

        // Calculate discounts and totals
        let discountAmount = 0;
        let promoDiscountAmount = 0;
        
        if (promo_code) {
            // Simple promo code logic (e.g., SAVE10 = 10% off)
            const match = promo_code.match(/SAVE(\d+)/);
            if (match) {
                const percent = parseInt(match[1]);
                promoDiscountAmount = (subtotal * percent / 100);
                discountAmount += promoDiscountAmount;
            }
        }

        const shippingAmount = shipping_method === 'courier' ? 300 : 0;
        const taxAmount = 0; // Simplified
        const totalAmount = subtotal + taxAmount + shippingAmount - discountAmount;

        // Create order
        const orderResult = await dbRun(`
            INSERT INTO orders (
                order_number, customer_id, customer_email, customer_phone, customer_first_name, customer_last_name,
                order_status, payment_status, payment_method, currency, subtotal, tax_amount, shipping_amount,
                discount_amount, total_amount, notes, promo_code, promo_discount_amount
            ) VALUES (?, ?, ?, ?, ?, ?, 'pending', 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            'TEMP', customer_id, customer_email, customer_phone || null, customer_first_name, customer_last_name,
            payment_method, currency, subtotal, taxAmount, shippingAmount, discountAmount, totalAmount,
            notes || null, promo_code || null, promoDiscountAmount
        ]);

        const orderId = orderResult.id;
        const orderNumber = generateOrderNumber(orderId);

        // Update order with order number
        await dbRun('UPDATE orders SET order_number = ? WHERE id = ?', [orderNumber, orderId]);

        // Insert order items
        for (const item of orderItems) {
            await dbRun(`
                INSERT INTO order_items (order_id, product_id, product_sku, product_name, product_image, quantity, unit_price, total_price, product_snapshot)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [orderId, item.product_id, item.product_sku, item.product_name, item.product_image, item.quantity, item.unit_price, item.total_price, item.product_snapshot]);
        }

        // Insert shipping address
        if (shipping_address) {
            await dbRun(`
                INSERT INTO shipping_addresses (
                    order_id, address_type, first_name, last_name, company_name, address_line_1, address_line_2,
                    city, state_province, postal_code, country, country_code, phone, email
                ) VALUES (?, 'shipping', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                orderId, shipping_address.first_name || customer_first_name, shipping_address.last_name || customer_last_name,
                shipping_address.company_name || null, shipping_address.address_line_1, shipping_address.address_line_2 || null,
                shipping_address.city, shipping_address.state_province || null, shipping_address.postal_code,
                shipping_address.country || 'Russia', shipping_address.country_code || 'RU',
                shipping_address.phone || customer_phone || null, customer_email
            ]);
        }

        // Insert billing address (use shipping if not provided)
        const billAddr = billing_address || shipping_address;
        if (billAddr) {
            await dbRun(`
                INSERT INTO shipping_addresses (
                    order_id, address_type, first_name, last_name, company_name, address_line_1, address_line_2,
                    city, state_province, postal_code, country, country_code, phone, email
                ) VALUES (?, 'billing', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                orderId, billAddr.first_name || customer_first_name, billAddr.last_name || customer_last_name,
                billAddr.company_name || null, billAddr.address_line_1, billAddr.address_line_2 || null,
                billAddr.city, billAddr.state_province || null, billAddr.postal_code,
                billAddr.country || 'Russia', billAddr.country_code || 'RU',
                billAddr.phone || customer_phone || null, customer_email
            ]);
        }

        // Log status change
        await logOrderStatusChange(orderId, null, 'pending', 'Order created', null, customer_id, 'customer');

        // Reduce stock in products service
        for (const item of items) {
            try {
                // Get current stock
                const productResponse = await axios.get(`${PRODUCTS_SERVICE_URL}/api/v1/products/${item.product_id}`);
                const currentStock = productResponse.data.data.stock_quantity;
                const newStock = currentStock - item.quantity;

                // Update stock
                await axios.patch(`${PRODUCTS_SERVICE_URL}/api/v1/products/${item.product_id}/stock`, {
                    stock_quantity: newStock,
                    reason: 'Order reservation',
                    reference_id: orderNumber,
                    reference_type: 'order'
                });
            } catch (err) {
                console.error(`Error reducing stock for product ${item.product_id}:`, err.message);
            }
        }

        // Get complete order
        const order = await dbGet('SELECT * FROM orders WHERE id = ?', [orderId]);
        const orderItemsResult = await dbQuery('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
        const addresses = await dbQuery('SELECT * FROM shipping_addresses WHERE order_id = ?', [orderId]);

        order.items = orderItemsResult;
        order.shipping_address = addresses.find(a => a.address_type === 'shipping') || null;
        order.billing_address = addresses.find(a => a.address_type === 'billing') || null;

        res.status(201).json({ success: true, data: order });
    } catch (err) {
        console.error('Error creating order:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// Get order by ID
app.get('/api/v1/orders/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const order = await dbGet('SELECT * FROM orders WHERE id = ?', [id]);
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        // Get order items
        const items = await dbQuery('SELECT * FROM order_items WHERE order_id = ?', [id]);

        // Get addresses
        const addresses = await dbQuery('SELECT * FROM shipping_addresses WHERE order_id = ?', [id]);

        // Get payment info
        const payment = await dbGet('SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1', [id]);

        // Get shipments
        const shipments = await dbQuery('SELECT * FROM shipments WHERE order_id = ?', [id]);

        // Get status history
        const statusHistory = await dbQuery('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at DESC', [id]);

        order.items = items.map(item => {
            if (item.product_snapshot) {
                try {
                    item.product_snapshot = JSON.parse(item.product_snapshot);
                } catch (e) {
                    item.product_snapshot = null;
                }
            }
            return item;
        });
        order.shipping_address = addresses.find(a => a.address_type === 'shipping') || null;
        order.billing_address = addresses.find(a => a.address_type === 'billing') || null;
        order.payment = payment || null;
        order.shipments = shipments;
        order.status_history = statusHistory;

        res.json({ success: true, data: order });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Get customer orders
app.get('/api/v1/orders/customer/:customerId', async (req, res) => {
    try {
        const { customerId } = req.params;
        const { page = 1, limit = 10, status } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let sql = 'SELECT * FROM orders WHERE customer_id = ?';
        const params = [customerId];

        if (status) {
            sql += ' AND order_status = ?';
            params.push(status);
        }

        // Get total count
        const countResult = await dbGet(sql.replace('SELECT *', 'SELECT COUNT(*) as count'), params);
        const total = countResult.count;

        sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const orders = await dbQuery(sql, params);

        // Get item counts for each order
        for (const order of orders) {
            const countResult = await dbGet('SELECT COUNT(*) as count FROM order_items WHERE order_id = ?', [order.id]);
            order.item_count = countResult.count;
        }

        res.json({
            success: true,
            data: orders,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Update order status
app.patch('/api/v1/orders/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { order_status, reason, internal_notes, changed_by } = req.body;

        if (!order_status) {
            return res.status(400).json({ success: false, error: 'order_status is required' });
        }

        const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        if (!validStatuses.includes(order_status)) {
            return res.status(400).json({ success: false, error: 'Invalid order_status' });
        }

        const order = await dbGet('SELECT * FROM orders WHERE id = ?', [id]);
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        const previousStatus = order.order_status;

        // Update order status
        await dbRun(`
            UPDATE orders SET order_status = ?, internal_notes = COALESCE(?, internal_notes), updated_at = CURRENT_TIMESTAMP 
            WHERE id = ?
        `, [order_status, internal_notes, id]);

        // Log status change
        await logOrderStatusChange(id, previousStatus, order_status, reason, internal_notes, changed_by, 'admin');

        res.json({
            success: true,
            data: {
                id: parseInt(id),
                order_number: order.order_number,
                previous_status: previousStatus,
                new_status: order_status,
                reason: reason || null,
                internal_notes: internal_notes || null,
                updated_at: new Date().toISOString()
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Cancel order
app.post('/api/v1/orders/:id/cancel', async (req, res) => {
    try {
        const { id } = req.params;
        const { reason, refund_method = 'original', cancelled_by } = req.body;

        const order = await dbGet('SELECT * FROM orders WHERE id = ?', [id]);
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        if (order.order_status === 'cancelled') {
            return res.status(400).json({ success: false, error: 'Order is already cancelled' });
        }

        if (order.order_status === 'delivered') {
            return res.status(400).json({ success: false, error: 'Cannot cancel delivered order' });
        }

        const previousStatus = order.order_status;

        // Update order
        await dbRun(`
            UPDATE orders SET 
                order_status = 'cancelled', 
                payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END,
                updated_at = CURRENT_TIMESTAMP 
            WHERE id = ?
        `, [id]);

        // Log status change
        await logOrderStatusChange(id, previousStatus, 'cancelled', reason || 'Order cancelled', null, cancelled_by, 'customer');

        // Restore stock
        const items = await dbQuery('SELECT * FROM order_items WHERE order_id = ?', [id]);
        for (const item of items) {
            try {
                const productResponse = await axios.get(`${PRODUCTS_SERVICE_URL}/api/v1/products/${item.product_id}`);
                const currentStock = productResponse.data.data.stock_quantity;
                const newStock = currentStock + item.quantity;

                await axios.patch(`${PRODUCTS_SERVICE_URL}/api/v1/products/${item.product_id}/stock`, {
                    stock_quantity: newStock,
                    reason: 'Order cancellation - stock restored',
                    reference_id: order.order_number,
                    reference_type: 'cancellation'
                });
            } catch (err) {
                console.error(`Error restoring stock for product ${item.product_id}:`, err.message);
            }
        }

        res.json({
            success: true,
            data: {
                id: parseInt(id),
                order_number: order.order_number,
                order_status: 'cancelled',
                payment_status: order.payment_status === 'paid' ? 'refunded' : order.payment_status,
                cancellation_reason: reason || 'Customer requested cancellation',
                refund_id: order.payment_status === 'paid' ? generateRefundId(id) : null,
                refund_amount: order.payment_status === 'paid' ? order.total_amount : 0,
                refund_method: order.payment_status === 'paid' ? refund_method : null,
                updated_at: new Date().toISOString()
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// ============== PAYMENTS ENDPOINTS ==============

// Process payment
app.post('/api/v1/payments', async (req, res) => {
    try {
        const {
            order_id, payment_method, payment_gateway, amount, currency = 'RUB',
            card_token, save_card, billing_address
        } = req.body;

        if (!order_id || !payment_method || !amount) {
            return res.status(400).json({ success: false, error: 'order_id, payment_method, and amount are required' });
        }

        const order = await dbGet('SELECT * FROM orders WHERE id = ?', [order_id]);
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        // Create payment record
        const paymentResult = await dbRun(`
            INSERT INTO payments (order_id, payment_id, payment_method, payment_gateway, amount, currency, status, processed_at)
            VALUES (?, ?, ?, ?, ?, ?, 'completed', CURRENT_TIMESTAMP)
        `, [order_id, 'TEMP', payment_method, payment_gateway || 'stripe', amount, currency]);

        const paymentId = generatePaymentId(paymentResult.id);
        await dbRun('UPDATE payments SET payment_id = ? WHERE id = ?', [paymentId, paymentResult.id]);

        // Update order payment status
        await dbRun(`
            UPDATE orders SET payment_status = 'paid', updated_at = CURRENT_TIMESTAMP WHERE id = ?
        `, [order_id]);

        const payment = await dbGet('SELECT * FROM payments WHERE id = ?', [paymentResult.id]);

        res.status(201).json({
            success: true,
            data: {
                ...payment,
                gateway_response: {
                    id: `ch_${Date.now()}`,
                    object: 'charge',
                    amount: amount * 100,
                    currency: currency.toLowerCase(),
                    status: 'succeeded'
                }
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Get payment by ID
app.get('/api/v1/payments/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const payment = await dbGet('SELECT p.*, o.order_number FROM payments p JOIN orders o ON p.order_id = o.id WHERE p.id = ?', [id]);
        
        if (!payment) {
            return res.status(404).json({ success: false, error: 'Payment not found' });
        }

        res.json({ success: true, data: payment });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Process refund
app.post('/api/v1/payments/refund', async (req, res) => {
    try {
        const { payment_id, amount, reason, refund_method = 'original', processed_by } = req.body;

        if (!payment_id || !amount) {
            return res.status(400).json({ success: false, error: 'payment_id and amount are required' });
        }

        const payment = await dbGet('SELECT * FROM payments WHERE id = ?', [payment_id]);
        if (!payment) {
            return res.status(404).json({ success: false, error: 'Payment not found' });
        }

        const refundResult = await dbRun(`
            INSERT INTO refunds (order_id, payment_id, refund_id, amount, reason, status, refund_method, processed_by, processed_at)
            VALUES (?, ?, ?, ?, ?, 'completed', ?, ?, CURRENT_TIMESTAMP)
        `, [payment.order_id, payment_id, 'TEMP', amount, reason || null, refund_method, processed_by || null]);

        const refundId = generateRefundId(refundResult.id);
        await dbRun('UPDATE refunds SET refund_id = ? WHERE id = ?', [refundId, refundResult.id]);

        // Update payment refunded amount
        await dbRun(`
            UPDATE payments SET 
                refunded_amount = refunded_amount + ?, 
                status = CASE WHEN refunded_amount + ? >= amount THEN 'refunded' ELSE 'partially_refunded' END,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `, [amount, amount, payment_id]);

        const refund = await dbGet('SELECT * FROM refunds WHERE id = ?', [refundResult.id]);

        res.status(201).json({ success: true, data: refund });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// ============== SHIPMENTS ENDPOINTS ==============

// Create shipment
app.post('/api/v1/shipments', async (req, res) => {
    try {
        const {
            order_id, carrier, shipping_method, tracking_number,
            estimated_delivery, notes
        } = req.body;

        if (!order_id || !carrier) {
            return res.status(400).json({ success: false, error: 'order_id and carrier are required' });
        }

        const order = await dbGet('SELECT * FROM orders WHERE id = ?', [order_id]);
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        const shipmentResult = await dbRun(`
            INSERT INTO shipments (order_id, shipment_number, carrier, shipping_method, tracking_number, estimated_delivery, notes, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
        `, [order_id, 'TEMP', carrier, shipping_method || 'courier', tracking_number || null, estimated_delivery || null, notes || null]);

        const shipmentNumber = generateShipmentNumber(shipmentResult.id);
        const trackingUrl = tracking_number ? `https://tracking.russianpost.ru/track?num=${tracking_number}` : null;
        
        await dbRun('UPDATE shipments SET shipment_number = ?, tracking_url = ? WHERE id = ?', 
            [shipmentNumber, trackingUrl, shipmentResult.id]);

        const shipment = await dbGet('SELECT s.*, o.order_number FROM shipments s JOIN orders o ON s.order_id = o.id WHERE s.id = ?', [shipmentResult.id]);

        res.status(201).json({ success: true, data: shipment });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Update shipment status
app.patch('/api/v1/shipments/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status, shipped_date, delivered_date, notes } = req.body;

        if (!status) {
            return res.status(400).json({ success: false, error: 'status is required' });
        }

        const shipment = await dbGet('SELECT * FROM shipments WHERE id = ?', [id]);
        if (!shipment) {
            return res.status(404).json({ success: false, error: 'Shipment not found' });
        }

        await dbRun(`
            UPDATE shipments SET 
                status = ?, 
                shipped_date = COALESCE(?, shipped_date),
                delivered_date = COALESCE(?, delivered_date),
                notes = COALESCE(?, notes),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `, [status, shipped_date || null, delivered_date || null, notes || null, id]);

        // If shipment is delivered, update order status
        if (status === 'delivered') {
            await dbRun(`
                UPDATE orders SET order_status = 'delivered', updated_at = CURRENT_TIMESTAMP WHERE id = ?
            `, [shipment.order_id]);
            
            await logOrderStatusChange(shipment.order_id, 'shipped', 'delivered', 'Package delivered', null, null, 'system');
        }

        const updated = await dbGet('SELECT * FROM shipments WHERE id = ?', [id]);

        res.json({ success: true, data: updated });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Track shipment (mock tracking info)
app.get('/api/v1/shipments/:id/track', async (req, res) => {
    try {
        const { id } = req.params;

        const shipment = await dbGet('SELECT * FROM shipments WHERE id = ?', [id]);
        if (!shipment) {
            return res.status(404).json({ success: false, error: 'Shipment not found' });
        }

        // Mock tracking events
        const trackingEvents = [
            {
                date: shipment.created_at,
                location: 'Moscow',
                status: 'Shipment created',
                description: 'Order processed and shipment created'
            }
        ];

        if (shipment.shipped_date) {
            trackingEvents.push({
                date: shipment.shipped_date,
                location: 'Moscow',
                status: 'Shipped',
                description: 'Package handed to carrier'
            });
        }

        if (shipment.status === 'in_transit') {
            trackingEvents.push({
                date: new Date().toISOString(),
                location: 'Moscow Sorting Center',
                status: 'In transit',
                description: 'Package processed at sorting facility'
            });
        }

        if (shipment.status === 'delivered') {
            trackingEvents.push({
                date: shipment.delivered_date || new Date().toISOString(),
                location: shipment.shipping_address ? JSON.parse(shipment.shipping_address).city : 'Destination',
                status: 'Delivered',
                description: 'Package delivered to recipient'
            });
        }

        res.json({
            success: true,
            data: {
                shipment_number: shipment.shipment_number,
                tracking_number: shipment.tracking_number,
                carrier: shipment.carrier,
                status: shipment.status,
                current_location: shipment.status === 'in_transit' ? 'Moscow Sorting Center' : (shipment.status === 'delivered' ? 'Delivered' : 'Warehouse'),
                estimated_delivery: shipment.estimated_delivery,
                tracking_events: trackingEvents,
                tracking_url: shipment.tracking_url
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// ============== ADMIN ORDERS ENDPOINTS ==============

// Get all orders (admin)
app.get('/api/v1/admin/orders', async (req, res) => {
    try {
        const { page = 1, limit = 20, status, date_from, date_to, customer_id } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let sql = 'SELECT * FROM orders WHERE 1=1';
        const params = [];

        if (status) {
            sql += ' AND order_status = ?';
            params.push(status);
        }
        if (customer_id) {
            sql += ' AND customer_id = ?';
            params.push(customer_id);
        }
        if (date_from) {
            sql += ' AND created_at >= ?';
            params.push(date_from);
        }
        if (date_to) {
            sql += ' AND created_at <= ?';
            params.push(date_to + ' 23:59:59');
        }

        // Get total count
        const countResult = await dbGet(sql.replace('SELECT *', 'SELECT COUNT(*) as count'), params);
        const total = countResult.count;

        sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const orders = await dbQuery(sql, params);

        // Get item counts for each order
        for (const order of orders) {
            const countResult = await dbGet('SELECT COUNT(*) as count FROM order_items WHERE order_id = ?', [order.id]);
            order.item_count = countResult.count;
        }

        res.json({
            success: true,
            data: orders,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Get order statistics (admin)
app.get('/api/v1/admin/orders/stats', async (req, res) => {
    try {
        const stats = await dbGet(`
            SELECT 
                COUNT(*) as total_orders,
                SUM(CASE WHEN order_status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
                SUM(CASE WHEN order_status = 'processing' THEN 1 ELSE 0 END) as processing_orders,
                SUM(CASE WHEN order_status = 'shipped' THEN 1 ELSE 0 END) as shipped_orders,
                SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) as delivered_orders,
                SUM(CASE WHEN order_status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_orders,
                SUM(CASE WHEN DATE(created_at) = DATE('now') THEN total_amount ELSE 0 END) as today_revenue,
                SUM(total_amount) as total_revenue
            FROM orders
        `);

        res.json({ success: true, data: stats });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'orders', timestamp: new Date().toISOString() });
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
    console.log(`Orders service running on port ${PORT}`);
});

module.exports = app;

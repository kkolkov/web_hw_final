# Структура базы данных - Микросервис заказов

База данных микросервиса заказов управляет обработкой заказов, информацией об оплате, деталями доставки и отслеживанием статуса заказов для интернет-магазина LightFactory.

## Схема базы данных

### 1. Таблица orders (Заказы)
```sql
CREATE TABLE orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    customer_id INT NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(20),
    customer_first_name VARCHAR(100) NOT NULL,
    customer_last_name VARCHAR(100) NOT NULL,
    order_status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    payment_method ENUM('card', 'cash', 'transfer', 'wallet') NOT NULL,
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
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_orders_customer (customer_id),
    INDEX idx_orders_status (order_status),
    INDEX idx_orders_date (created_at),
    INDEX idx_orders_number (order_number)
);
```

Описание полей:
- `id`: Уникальный идентификатор заказа
- `order_number`: Читаемый номер заказа (например, "ЗАК-001")
- `customer_id`: Ссылка на клиента (из сервиса пользователей)
- `customer_email`: Email клиента для уведомлений о заказе
- `customer_phone`: Номер телефона клиента
- `customer_first_name`, `customer_last_name`: Имя клиента
- `order_status`: Текущий статус заказа
- `payment_status`: Статус обработки оплаты
- `payment_method`: Payment method used
- `currency`: Валюта заказа
- `subtotal`: Сумма товаров до скидок и доставки
- `tax_amount`: Сумма налога
- `shipping_amount`: Стоимость доставки
- `discount_amount`: Общая сумма скидки
- `total_amount`: Итоговая сумма заказа
- `notes`: Примечания клиента к заказу
- `internal_notes`: Внутренние заметки администратора
- `promo_code`: Примененный промокод
- `promo_discount_amount`: Скидка от промокода
- `ip_address`: IP-адрес клиента
- `user_agent`: User Agent браузера
- `created_at`, `updated_at`: Временные метки

### 2. Таблица order_items (Товары в заказе)
```sql
CREATE TABLE order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    product_sku VARCHAR(50) NOT NULL,
    product_name VARCHAR(200) NOT NULL,
    product_image VARCHAR(255),
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    product_snapshot JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_order_items_order (order_id),
    INDEX idx_order_items_product (product_id)
);
```

Описание полей:
- `id`: Уникальный идентификатор позиции заказа
- `order_id`: Ссылка на заказ
- `product_id`: Ссылка на товар (из сервиса товаров)
- `product_sku`: Артикул товара на момент заказа
- `product_name`: Название товара на момент заказа
- `product_image`: URL изображения товара на момент заказа
- `quantity`: Количество товара
- `unit_price`: Цена за единицу на момент заказа
- `total_price`: Итоговая цена позиции (количество × цена за единицу)
- `product_snapshot`: JSON с данными товара на момент заказа
- `created_at`: Временная метка создания

### 3. Таблица shipping_addresses (Адреса доставки)
```sql
CREATE TABLE shipping_addresses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    address_type ENUM('shipping', 'billing') DEFAULT 'shipping',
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
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_shipping_order (order_id)
);
```

Описание полей:
- `id`: Уникальный идентификатор адреса
- `order_id`: Ссылка на заказ
- `address_type`: Тип адреса (доставка или оплата)
- `first_name`, `last_name`: Имя получателя
- `company_name`: Название компании (необязательно)
- `address_line_1`, `address_line_2`: Адрес улицы
- `city`: Название города
- `state_province`: Область или регион
- `postal_code`: Почтовый индекс
- `country`: Название страны
- `country_code`: ISO код страны
- `phone`: Контактный телефон
- `email`: Контактный email
- `is_default`: Является ли адресом по умолчанию
- `created_at`: Временная метка создания

### 4. Таблица payments (Платежи)
```sql
CREATE TABLE payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    payment_id VARCHAR(100) NOT NULL UNIQUE,
    payment_method ENUM('card', 'cash', 'transfer', 'wallet') NOT NULL,
    payment_gateway VARCHAR(50),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',
    status ENUM('pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded') DEFAULT 'pending',
    transaction_id VARCHAR(100),
    authorization_code VARCHAR(100),
    gateway_response JSON,
    failure_reason TEXT,
    refunded_amount DECIMAL(10,2) DEFAULT 0,
    refund_reason TEXT,
    processed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_payments_order (order_id),
    INDEX idx_payments_status (status),
    INDEX idx_payments_gateway (payment_gateway),
    INDEX idx_payments_transaction (transaction_id)
);
```

Описание полей:
- `id`: Уникальный идентификатор платежа
- `order_id`: Ссылка на заказ
- `payment_id`: Внутренний идентификатор платежа
- `payment_method`: Payment method used
- `payment_gateway`: Платежный процессор (например, "robokassa", "yookassa")
- `amount`: Сумма платежа
- `currency`: Валюта платежа
- `status`: Статус обработки платежа
- `transaction_id`: ID транзакции платежного шлюза
- `authorization_code`: Код авторизации от шлюза
- `gateway_response`: Полный ответ от платежного шлюза
- `failure_reason`: Причина неудачи платежа
- `refunded_amount`: Сумма возврата
- `refund_reason`: Причина возврата
- `processed_at`: Время обработки платежа
- `created_at`, `updated_at`: Временные метки

### 5. Таблица shipments (Отправки)
```sql
CREATE TABLE shipments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    shipment_number VARCHAR(50) NOT NULL UNIQUE,
    tracking_number VARCHAR(100),
    carrier VARCHAR(100),
    shipping_method VARCHAR(100),
    status ENUM('pending', 'processing', 'shipped', 'in_transit', 'delivered', 'returned') DEFAULT 'pending',
    shipped_date TIMESTAMP NULL,
    delivered_date TIMESTAMP NULL,
    estimated_delivery DATE,
    shipping_address JSON,
    tracking_url VARCHAR(500),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_shipments_order (order_id),
    INDEX idx_shipments_tracking (tracking_number),
    INDEX idx_shipments_status (status)
);
```

Описание полей:
- `id`: Уникальный идентификатор отправки
- `order_id`: Ссылка на заказ
- `shipment_number`: Внутренний номер отправки
- `tracking_number`: Трек-номер перевозчика
- `carrier`: Перевозчик (например, "Почта России", "СДЭК")
- `shipping_method`: Способ доставки (например, "курьер", "самовывоз")
- `status`: Статус отправки
- `shipped_date`: Когда отправка была отправлена
- `delivered_date`: Когда отправка была доставлена
- `estimated_delivery`: Ожидаемая дата доставки
- `shipping_address`: Снимок адреса доставки
- `tracking_url`: URL для отслеживания отправки
- `notes`: Примечания к отправке
- `created_at`, `updated_at`: Временные метки

### 6. Таблица order_status_history (История статусов заказа)
```sql
CREATE TABLE order_status_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    previous_status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled'),
    new_status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL,
    reason VARCHAR(255),
    notes TEXT,
    changed_by INT,
    changed_by_type ENUM('system', 'admin', 'customer') DEFAULT 'system',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_status_history_order (order_id),
    INDEX idx_status_history_date (created_at)
);
```

Описание полей:
- `id`: Уникальный идентификатор записи истории
- `order_id`: Ссылка на заказ
- `previous_status`: Предыдущий статус заказа
- `new_status`: New order status
- `reason`: Reason for status change
- `notes`: Additional notes about change
- `changed_by`: User ID who made the change
- `changed_by_type`: Type of user who made change
- `created_at`: When status was changed

### 7. Order Notes Table
```sql
CREATE TABLE order_notes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    note_type ENUM('internal', 'customer', 'system') DEFAULT 'internal',
    title VARCHAR(255),
    content TEXT NOT NULL,
    is_visible_to_customer BOOLEAN DEFAULT FALSE,
    created_by INT,
    created_by_type ENUM('admin', 'system', 'customer') DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_order_notes_order (order_id),
    INDEX idx_order_notes_type (note_type),
    INDEX idx_order_notes_visible (is_visible_to_customer)
);
```

Описание полей:
- `id`: Unique note identifier
- `order_id`: Ссылка на заказ
- `note_type`: Type of note
- `title`: Note title (optional)
- `content`: Note content
- `is_visible_to_customer`: Whether customer can see this note
- `created_by`: User ID who created note
- `created_by_type`: Type of user who created note
- `created_at`: When note was created

### 8. Refunds Table
```sql
CREATE TABLE refunds (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    payment_id INT NOT NULL,
    refund_id VARCHAR(100) NOT NULL UNIQUE,
    amount DECIMAL(10,2) NOT NULL,
    reason VARCHAR(255),
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    refund_method ENUM('original', 'store_credit', 'bank_transfer') DEFAULT 'original',
    processed_by INT,
    processed_at TIMESTAMP NULL,
    gateway_refund_id VARCHAR(100),
    gateway_response JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
    INDEX idx_refunds_order (order_id),
    INDEX idx_refunds_payment (payment_id),
    INDEX idx_refunds_status (status)
);
```

Описание полей:
- `id`: Unique refund identifier
- `order_id`: Ссылка на заказ
- `payment_id`: Reference to payment being refunded
- `refund_id`: Internal refund identifier
- `amount`: Refund amount
- `reason`: Reason for refund
- `status`: Refund processing status
- `refund_method`: How refund is processed
- `processed_by`: Admin who processed refund
- `processed_at`: When refund was processed
- `gateway_refund_id`: Gateway refund transaction ID
- `gateway_response`: Gateway response
- `created_at`, `updated_at`: Временные метки

## Relationships

### Entity Relationship Diagram
```
Orders (1) -----> (N) Order_Items
Orders (1) -----> (N) Shipping_Addresses
Orders (1) -----> (N) Payments
Orders (1) -----> (N) Shipments
Orders (1) -----> (N) Order_Status_History
Orders (1) -----> (N) Order_Notes
Orders (1) -----> (N) Refunds
Payments (1) -----> (N) Refunds
```

## Data Types and Constraints

### Validation Rules
- Order numbers must be unique and follow format: ORD-XXXXX
- Total amount must equal subtotal + tax + shipping - discounts
- Order item quantities must be positive integers
- Payment amounts must be positive
- Email addresses must be valid format
- Phone numbers must follow international format
- Postal codes must be valid for country

### Default Values
- `order_status`: 'pending'
- `payment_status`: 'pending'
- `currency`: 'RUB'
- `address_type`: 'shipping'
- `shipment_status`: 'pending'
- `note_type`: 'internal'
- `refund_method`: 'original'

## Sample Data

### Orders Sample
```sql
INSERT INTO orders (
    order_number, customer_id, customer_email, customer_first_name, customer_last_name,
    order_status, payment_status, payment_method, subtotal, tax_amount, shipping_amount,
    discount_amount, total_amount
) VALUES (
    'ORD-001', 123, 'alex.petrov@email.com', 'Alexander', 'Petrov',
    'processing', 'paid', 'card', 5900.00, 0.00, 300.00, 250.00, 5950.00
);
```

### Order Items Sample
```sql
INSERT INTO order_items (
    order_id, product_id, product_sku, product_name, quantity, unit_price, total_price
) VALUES 
(1, 1, 'LED-PREM-12W-E27', 'LED Lamp Premium', 2, 1250.00, 2500.00),
(1, 3, 'LED-FIL-6W-E27', 'LED Filament Lamp', 1, 950.00, 950.00),
(1, 4, 'LED-SMART-9W-E27', 'Smart LED Lamp', 1, 2450.00, 2450.00);
```

### Payments Sample
```sql
INSERT INTO payments (
    order_id, payment_id, payment_method, payment_gateway, amount, status, transaction_id
) VALUES (
    1, 'PAY-001', 'card', 'stripe', 5950.00, 'completed', 'ch_3O4fXr2eZvKYlo2C0X7X2eZv'
);
```

## Indexes and Performance

### Additional Performance Indexes
```sql
-- Orders table additional indexes
CREATE INDEX idx_orders_customer_status ON orders(customer_id, order_status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_total ON orders(total_amount);

-- Order items additional indexes
CREATE INDEX idx_order_items_sku ON order_items(product_sku);

-- Payments additional indexes
CREATE INDEX idx_payments_amount ON payments(amount);
CREATE INDEX idx_payments_created ON payments(created_at);

-- Shipments additional indexes
CREATE INDEX idx_shipments_carrier ON shipments(carrier);
CREATE INDEX idx_shipments_date ON shipments(shipped_date);

-- Status history additional indexes
CREATE INDEX idx_status_history_user ON order_status_history(changed_by);
```

## Backup and Recovery

### Backup Strategy
- Real-time replication to backup database
- Daily full backups at 3:00 AM
- Hourly transaction log backups
- Point-in-time recovery capability
- Automated backup verification and testing

### Recovery Procedures
1. Identify point of failure
2. Restore from latest full backup
3. Apply transaction logs up to recovery point
4. Verify data integrity with checksums
5. Update application configuration
6. Test critical functionality

## Performance Considerations

### Query Optimization
- Use composite indexes for common query patterns
- Implement read replicas for reporting queries
- Partition large tables by date ranges
- Optimize JSON queries with proper indexing
- Cache frequently accessed order data

### Scaling Strategy
- Horizontal scaling with read replicas
- Database sharding by customer ID for large scale
- Connection pooling with proper timeout settings
- Implement query result caching
- Monitor slow queries and optimize regularly

## Security Considerations

### Data Protection
- Encrypt sensitive payment data at rest
- Mask credit card numbers in logs
- Use parameterized queries to prevent SQL injection
- Implement data retention policies
- Regular security audits and penetration testing

### Access Control
- Role-based access control for different user types
- Audit logging for all data modifications
- IP whitelisting for admin access
- Multi-factor authentication for admin users
- Principle of least privilege for database access

## Order Processing Workflow

### Typical Order Flow
1. Order Creation - Customer places order
2. Payment Processing - Payment gateway integration
3. Inventory Update - Reserve stock, update inventory
4. Order Confirmation - Send confirmation email
5. Order Processing - Admin reviews and processes
6. Shipment Creation - Generate shipping labels
7. Fulfillment - Package and ship order
8. Delivery - Track until delivered
9. Completion - Archive completed orders

### Status Transitions
```
pending -> processing -> shipped -> delivered
pending -> cancelled (any time)
processing -> cancelled (before shipping)
shipped -> delivered
shipped -> returned (delivery issues)
```

## Integration Points

### External Services
- Payment Gateways: Stripe, PayPal, YooKassa
- Shipping Carriers: Russian Post, EMS, Courier services
- Email Service: SendGrid, Mailgun for notifications
- SMS Service: Twilio for SMS notifications
- Analytics: Google Analytics, custom tracking

### Internal Services
- Products Service: Product information and inventory
- Users Service: Customer information and authentication
- Notifications Service: Email and SMS notifications
- Analytics Service: Order analytics and reporting

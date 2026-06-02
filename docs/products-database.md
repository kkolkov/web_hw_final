# Структура базы данных - Микросервис товаров

## Обзор
База данных микросервиса товаров хранит информацию о лампах, категориях и атрибутах продукции для интернет-магазина LightFactory.

## Схема базы данных

### 1. Таблица categories (Категории)
```sql
CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    image_url VARCHAR(255),
    parent_id INT NULL,
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
);
```

Описание полей:
- `id`: Уникальный идентификатор категории
- `name`: Название категории (например, "LED лампы", "Галогенные лампы")
- `slug`: URL-идентификатор категории
- `description`: Описание категории
- `image_url`: URL изображения категории
- `parent_id`: Для вложенных категорий (NULL для корневых)
- `sort_order`: Display order
- `is_active`: Видимость категории
- `created_at`, `updated_at`: Временные метки

### 2. Таблица products (Товары)
```sql
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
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
    category_id INT NOT NULL,
    brand VARCHAR(100),
    manufacturer VARCHAR(100),
    warranty_period INT DEFAULT 24,
    energy_efficiency VARCHAR(10),
    image_url VARCHAR(255),
    gallery_images JSON,
    is_active BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    stock_quantity INT DEFAULT 0,
    min_stock_level INT DEFAULT 5,
    track_stock BOOLEAN DEFAULT TRUE,
    meta_title VARCHAR(200),
    meta_description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);
```

Описание полей:
- `id`: Уникальный идентификатор товара
- `sku`: Артикул товара (например, "LED-PREM-12W-E27")
- `name`: Название товара
- `slug`: URL-идентификатор товара
- `description`: Полное описание товара
- `short_description`: Краткое описание для списков
- `price`: Текущая цена продажи
- `compare_price`: Исходная цена для отображения скидки
- `cost_price`: Себестоимость
- `weight`: Вес товара в кг
- `dimensions`: Габариты товара (например, "60x110мм")
- `category_id`: Ссылка на категорию
- `brand`: Бренд товара
- `manufacturer`: Наименование производителя
- `warranty_period`: Гарантийный период в месяцах
- `energy_efficiency`: Класс энергоэффективности (A++, A+ и т.д.)
- `image_url`: Основное изображение товара
- `gallery_images`: JSON массив дополнительных изображений
- `is_active`: Видимость товара
- `is_featured`: Флаг рекомендуемого товара
- `stock_quantity`: Доступный остаток
- `min_stock_level`: Порог низкого остатка
- `track_stock`: Отслеживать ли инвентарь
- `meta_title`, `meta_description`: SEO метаданные

### 3. Таблица product_specifications (Характеристики товаров)
```sql
CREATE TABLE product_specifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    spec_name VARCHAR(100) NOT NULL,
    spec_value VARCHAR(200) NOT NULL,
    spec_unit VARCHAR(20),
    is_filterable BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
```

Описание полей:
- `id`: Уникальный идентификатор характеристики
- `product_id`: Ссылка на товар
- `spec_name`: Название характеристики (например, "Мощность", "Тип цоколя")
- `spec_value`: Значение характеристики (например, "12W", "E27")
- `spec_unit`: Единица измерения (например, "Вт", "мм")
- `is_filterable`: Можно ли использовать для фильтрации
- `created_at`: Creation timestamp

Примеры характеристик:
- Мощность: 12W, 8W, 15W и т.д.
- Тип цоколя: E27, E14, GU10, MR16
- Цветовая температура: 2700K, 4000K, 6500K
- Световой поток: 1050 лм, 800 лм и т.д.
- Индекс цветопередачи: RA > 80
- Угол свечения: 230°, 120° и т.д.
- Рабочее напряжение: 220-240В
- Срок службы: 25000 часов

### 4. Таблица product_reviews (Отзывы на товары)
```sql
CREATE TABLE product_reviews (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    customer_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(200),
    review_text TEXT,
    is_verified_purchase BOOLEAN DEFAULT FALSE,
    is_approved BOOLEAN DEFAULT FALSE,
    helpful_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
```
Описание полей:
- `id`: Уникальный идентификатор отзыва
- `product_id`: Ссылка на товар
- `customer_id`: Ссылка на клиента (из сервиса пользователей)
- `rating`: Рейтинг звезд (1-5)
- `title`: Заголовок отзыва
- `review_text`: Полный текст отзыва
- `is_verified_purchase`: Индикатор подтвержденной покупки
- `is_approved`: Статус модерации отзыва
- `helpful_count`: Количество полезных голосов
- `created_at`, `updated_at`: Временные метки

### 5. Таблица product_images (Изображения товаров)
```sql
CREATE TABLE product_images (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    alt_text VARCHAR(200),
    sort_order INT DEFAULT 0,
    is_main BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
```

Описание полей:
- `id`: Уникальный идентификатор изображения
- `product_id`: Ссылка на товар
- `image_url`: URL изображения
- `alt_text`: Альтернативный текст для доступности
- `sort_order`: Display order
- `is_main`: Флаг основного изображения товара
- `created_at`: Creation timestamp

### 6. Таблица inventory_logs (Логи инвентаря)
```sql
CREATE TABLE inventory_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    quantity_change INT NOT NULL,
    previous_quantity INT NOT NULL,
    new_quantity INT NOT NULL,
    reason VARCHAR(100) NOT NULL,
    reference_id VARCHAR(50),
    reference_type VARCHAR(50),
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
```

Описание полей:
- `id`: Уникальный идентификатор лога
- `product_id`: Ссылка на товар
- `quantity_change`: Изменение количества (положительное для добавления, отрицательное для вычитания)
- `previous_quantity`: Остаток до изменения
- `new_quantity`: Остаток после изменения
- `reason`: Причина изменения (продажа, возврат, корректировка и т.д.)
- `reference_id`: Связанный ID заказа или транзакции
- `reference_type`: Тип ссылки (заказ, возврат, ручная)
- `created_by`: Пользователь, внесший изменение
- `created_at`: Временная метка

## Индексы

### Индексы производительности
```sql
-- Индексы таблицы товаров
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_products_featured ON products(is_featured);
CREATE INDEX idx_products_price ON products(price);
CREATE INDEX idx_products_stock ON products(stock_quantity);

-- Индексы таблицы категорий
CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_active ON categories(is_active);
CREATE INDEX idx_categories_slug ON categories(slug);

-- Индексы характеристик товаров
CREATE INDEX idx_specs_product ON product_specifications(product_id);
CREATE INDEX idx_specs_filterable ON product_specifications(is_filterable);
CREATE INDEX idx_specs_name_value ON product_specifications(spec_name, spec_value);

-- Индексы отзывов
CREATE INDEX idx_reviews_product ON product_reviews(product_id);
CREATE INDEX idx_reviews_approved ON product_reviews(is_approved);
CREATE INDEX idx_reviews_rating ON product_reviews(rating);

-- Индексы изображений
CREATE INDEX idx_images_product ON product_images(product_id);
CREATE INDEX idx_images_sort ON product_images(product_id, sort_order);

-- Индексы логов инвентаря
CREATE INDEX idx_logs_product ON inventory_logs(product_id);
CREATE INDEX idx_logs_created ON inventory_logs(created_at);
```

## Связи

### Диаграмма связей сущностей
```
Categories (1) -----> (N) Products
Products (1) -----> (N) Product_Specifications
Products (1) -----> (N) Product_Images
Products (1) -----> (N) Product_Reviews
Products (1) -----> (N) Inventory_Logs
Categories (1) -----> (N) Categories (self-referencing)
```

## Типы данных и ограничения

### Правила валидации
- Артикул должен быть уникальным и следовать шаблону: ТИП-ПРЕФИКС-МОЩНОСТЬ-ЦОКОЛЬ
- Цена должна быть больше 0
- Количество на складе не может быть отрицательным
- Рейтинг должен быть от 1 до 5
- URL должны быть в корректном формате
- Email адреса должны быть в корректном формате

### Значения по умолчанию
- `is_active`: TRUE для новых товаров
- `is_featured`: FALSE
- `stock_quantity`: 0
- `min_stock_level`: 5
- `track_stock`: TRUE
- `warranty_period`: 24 месяца
- `sort_order`: 0

## Примеры данных

### Пример категорий
```sql
INSERT INTO categories (name, slug, description) VALUES
('LED Lamps', 'led-lamps', 'Energy-efficient LED lighting solutions'),
('Halogen Lamps', 'halogen-lamps', 'Traditional halogen lighting'),
('Energy Saving', 'energy-saving', 'Compact fluorescent lamps'),
('Smart Lamps', 'smart-lamps', 'WiFi and Bluetooth enabled lamps');
```

### Пример товаров
```sql
INSERT INTO products (sku, name, slug, description, price, category_id, stock_quantity) VALUES
('LED-PREM-12W-E27', 'LED Lamp Premium', 'led-lamp-premium', 'High-quality LED lamp with premium characteristics', 1250.00, 1, 45),
('LED-STD-8W-E27', 'LED Lamp Standard', 'led-lamp-standard', 'Standard LED lamp for everyday use', 450.00, 1, 120);
```

### Пример характеристик
```sql
INSERT INTO product_specifications (product_id, spec_name, spec_value, spec_unit, is_filterable) VALUES
(1, 'Power', '12', 'W', TRUE),
(1, 'Base Type', 'E27', '', TRUE),
(1, 'Color Temperature', '2700', 'K', TRUE),
(1, 'Luminous Flux', '1050', 'lm', FALSE);
```

## Резервное копирование и восстановление

### Стратегия резервного копирования
- Ежедневное полное резервное копирование в 2:00
- Почасовое инкрементное резервное копирование
- Возможность восстановления на момент времени
- Автоматическая проверка резервных копий

### Процедуры восстановления
1. Определить точку восстановления
2. Восстановить полную резервную копию
3. Применить инкрементные логи
4. Проверить целостность данных
5. Обновить подключения приложения

## Рекомендации по производительности

### Оптимизация запросов
- Использовать подходящие индексы для частых запросов
- Реализовать реплики чтения для отчетности
- Кэшировать часто запрашиваемые товары
- Оптимизировать хранение изображений с CDN

### Стратегия масштабирования
- Горизонтальное масштабирование с репликами чтения
- Разбивать большие таблицы по диапазонам дат
- Реализовать пул соединений
- Регулярно мониторить производительность запросов

## Рекомендации по безопасности

### Защита данных
- Шифровать конфиденциальные данные при хранении
- Использовать параметризованные запросы
- Реализовать безопасность на уровне строк
- Регулярные аудиты безопасности

### Контроль доступа
- Контроль доступа на основе ролей
- Аутентификация и авторизация API
- Логирование аудита изменений данных
- Принцип наименьших привилегий

# Инструкция по проверке микросервисов в Postman

## 1. Настройка окружения (Environment)

Создай новое окружение в Postman:

```
Name: LightFactory Local
Variables:
- productsUrl = http://localhost:3001
- ordersUrl = http://localhost:3002
- accessToken = (пока пусто, авторизация не требуется)
```

## 2. Products Service (Порт 3001)

### Коллекция: Products API

#### 2.1 Получить все категории
```
GET {{productsUrl}}/api/v1/categories
```
**Expected:** 200 OK, массив категорий с полями id, name, slug, product_count

#### 2.2 Получить категорию по ID
```
GET {{productsUrl}}/api/v1/categories/1
```

#### 2.3 Создать категорию (Admin)
```
POST {{productsUrl}}/api/v1/categories
Content-Type: application/json

Body (raw JSON):
{
    "name": "Тестовая категория",
    "slug": "test-category",
    "description": "Описание тестовой категории",
    "sort_order": 5,
    "is_active": true
}
```
**Expected:** 201 Created

#### 2.4 Обновить категорию
```
PUT {{productsUrl}}/api/v1/categories/1
Content-Type: application/json

Body:
{
    "name": "LED лампы (обновлено)",
    "description": "Обновленное описание"
}
```

---

#### 2.5 Получить все товары
```
GET {{productsUrl}}/api/v1/products
```
**Expected:** 200 OK, массив товаров с пагинацией

#### 2.6 Получить товары с фильтрами
```
GET {{productsUrl}}/api/v1/products?category_id=1&min_price=100&max_price=1500&sort=price&order=asc
```

#### 2.7 Поиск товаров
```
GET {{productsUrl}}/api/v1/products?search=LED
```

#### 2.8 Получить товар по ID
```
GET {{productsUrl}}/api/v1/products/1
```
**Expected:** 200 OK, полная информация о товаре с характеристиками

#### 2.9 Создать товар
```
POST {{productsUrl}}/api/v1/products
Content-Type: application/json

Body:
{
    "sku": "LED-TEST-10W-E27",
    "name": "Тестовая LED лампа 10W",
    "slug": "test-led-lamp-10w-e27",
    "description": "Тестовая лампа для проверки API",
    "short_description": "Тестовая LED лампа",
    "price": 650.00,
    "compare_price": 750.00,
    "category_id": 1,
    "brand": "TestBrand",
    "stock_quantity": 100,
    "specifications": [
        {"name": "Мощность", "value": "10", "unit": "Вт", "is_filterable": true},
        {"name": "Тип цоколя", "value": "E27", "unit": "", "is_filterable": true}
    ]
}
```
**Expected:** 201 Created, возвращает созданный товар

#### 2.10 Обновить товар
```
PUT {{productsUrl}}/api/v1/products/1
Content-Type: application/json

Body:
{
    "price": 999.99,
    "stock_quantity": 50,
    "description": "Обновленное описание товара"
}
```

#### 2.11 Обновить остатки
```
PATCH {{productsUrl}}/api/v1/products/1/stock
Content-Type: application/json

Body:
{
    "stock_quantity": 75,
    "reason": "Stock adjustment test",
    "reference_id": "ADJ-001",
    "reference_type": "manual"
}
```

#### 2.12 Удалить товар
```
DELETE {{productsUrl}}/api/v1/products/4
```
**Expected:** 204 No Content

---

#### 2.13 Получить отзывы товара
```
GET {{productsUrl}}/api/v1/products/1/reviews
```

#### 2.14 Создать отзыв
```
POST {{productsUrl}}/api/v1/products/1/reviews
Content-Type: application/json

Body:
{
    "customer_id": 999,
    "rating": 5,
    "title": "Отличный товар!",
    "review_text": "Проверка API отзывов",
    "is_verified_purchase": true
}
```

#### 2.15 Health Check
```
GET {{productsUrl}}/health
```

---

## 3. Orders Service (Порт 3002)

### Коллекция: Orders API

#### 3.1 Создать заказ (Полный тест)
```
POST {{ordersUrl}}/api/v1/orders
Content-Type: application/json

Body:
{
    "customer_id": 123,
    "customer_email": "test@example.com",
    "customer_phone": "+7 (916) 123-45-67",
    "customer_first_name": "Иван",
    "customer_last_name": "Петров",
    "payment_method": "card",
    "currency": "RUB",
    "items": [
        {
            "product_id": 1,
            "quantity": 2,
            "unit_price": 1250.00
        },
        {
            "product_id": 2,
            "quantity": 1,
            "unit_price": 450.00
        }
    ],
    "shipping_address": {
        "first_name": "Иван",
        "last_name": "Петров",
        "address_line_1": "ул. Тверская, 15",
        "address_line_2": "кв. 42",
        "city": "Москва",
        "postal_code": "125009",
        "country": "Россия",
        "country_code": "RU",
        "phone": "+7 (916) 123-45-67"
    },
    "shipping_method": "courier",
    "promo_code": "SAVE10",
    "notes": "Пожалуйста, доставьте после 18:00"
}
```
**Expected:** 201 Created, возвращает заказ с order_number, items, addresses

#### 3.2 Получить заказ по ID
```
GET {{ordersUrl}}/api/v1/orders/1
```

#### 3.3 Получить заказы клиента
```
GET {{ordersUrl}}/api/v1/orders/customer/123
```

#### 3.4 Обновить статус заказа
```
PATCH {{ordersUrl}}/api/v1/orders/1/status
Content-Type: application/json

Body:
{
    "order_status": "processing",
    "reason": "Order confirmed and processing",
    "internal_notes": "Check inventory",
    "changed_by": 1
}
```

#### 3.5 Отменить заказ
```
POST {{ordersUrl}}/api/v1/orders/1/cancel
Content-Type: application/json

Body:
{
    "reason": "Customer requested cancellation",
    "refund_method": "original",
    "cancelled_by": 123
}
```
**Note:** При отмене остатки товаров автоматически возвращаются

---

#### 3.6 Создать платеж
```
POST {{ordersUrl}}/api/v1/payments
Content-Type: application/json

Body:
{
    "order_id": 1,
    "payment_method": "card",
    "payment_gateway": "stripe",
    "amount": 5950.00,
    "currency": "RUB",
    "card_token": "tok_test_123"
}
```

#### 3.7 Получить информацию о платеже
```
GET {{ordersUrl}}/api/v1/payments/1
```

#### 3.8 Создать возврат
```
POST {{ordersUrl}}/api/v1/payments/refund
Content-Type: application/json

Body:
{
    "payment_id": 1,
    "amount": 2500.00,
    "reason": "Partial refund - customer returned one item",
    "refund_method": "original",
    "processed_by": 1
}
```

---

#### 3.9 Создать отправку
```
POST {{ordersUrl}}/api/v1/shipments
Content-Type: application/json

Body:
{
    "order_id": 1,
    "carrier": "Почта России",
    "shipping_method": "courier",
    "tracking_number": "RU123456789",
    "estimated_delivery": "2024-03-20",
    "notes": "Хрупкий товар - обращайтесь осторожно"
}
```

#### 3.10 Обновить статус отправки
```
PATCH {{ordersUrl}}/api/v1/shipments/1/status
Content-Type: application/json

Body:
{
    "status": "shipped",
    "shipped_date": "2024-03-15T10:00:00Z",
    "notes": "Передано в доставку"
}
```

#### 3.11 Отследить отправку
```
GET {{ordersUrl}}/api/v1/shipments/1/track
```

---

#### 3.12 Admin: Получить все заказы
```
GET {{ordersUrl}}/api/v1/admin/orders
```

#### 3.13 Admin: Получить заказы с фильтрами
```
GET {{ordersUrl}}/api/v1/admin/orders?status=processing&date_from=2024-03-01&date_to=2024-03-31
```

#### 3.14 Admin: Получить статистику
```
GET {{ordersUrl}}/api/v1/admin/orders/stats
```

#### 3.15 Health Check
```
GET {{ordersUrl}}/health
```

---

## 4. Тестовый сценарий (End-to-End)

### Шаг 1: Создай товар
```
POST {{productsUrl}}/api/v1/products
```
**Сохрани** `id` созданного товара

### Шаг 2: Обнови остатки
```
PATCH {{productsUrl}}/api/v1/products/{id}/stock
```

### Шаг 3: Создай заказ с этим товаром
```
POST {{ordersUrl}}/api/v1/orders
{
    "items": [{"product_id": {id}, "quantity": 2}]
}
```
**Сохрани** `order_number` и `id` заказа

### Шаг 4: Проверь уменьшение остатков
```
GET {{productsUrl}}/api/v1/products/{id}
```
**Проверь:** `stock_quantity` должен уменьшиться

### Шаг 5: Оплати заказ
```
POST {{ordersUrl}}/api/v1/payments
{
    "order_id": {order_id}
}
```

### Шаг 6: Создай отправку
```
POST {{ordersUrl}}/api/v1/shipments
{
    "order_id": {order_id}
}
```

### Шаг 7: Обнови статус отправки
```
PATCH {{ordersUrl}}/api/v1/shipments/{id}/status
{
    "status": "delivered"
}
```
**Проверь:** статус заказа тоже должен измениться на `delivered`

### Шаг 8: Отмени заказ (тест возврата остатков)
```
POST {{ordersUrl}}/api/v1/orders/{id}/cancel
```
**Проверь:** остатки товара должны вернуться

---

## 5. Ожидаемые коды ответов

| Код | Значение | Когда возникает |
|-----|----------|-----------------|
| 200 | OK | Успешный GET, PUT, PATCH |
| 201 | Created | Успешное создание ресурса |
| 204 | No Content | Успешное удаление |
| 400 | Bad Request | Невалидные данные |
| 404 | Not Found | Ресурс не найден |
| 409 | Conflict | Дубликат SKU/Slug |
| 500 | Server Error | Ошибка сервера |

---

## 6. Структура ответов

### Успешный ответ:
```json
{
    "success": true,
    "data": { ... }
}
```

### Ошибка:
```json
{
    "success": false,
    "error": "Error message"
}
```

### Список с пагинацией:
```json
{
    "success": true,
    "data": [ ... ],
    "pagination": {
        "total": 100,
        "page": 1,
        "limit": 20,
        "pages": 5
    }
}
```

# Микросервисы LightFactory

Этот проект содержит три микросервиса для интернет-магазина LightFactory:

1. **Products Service** - микросервис товаров
2. **Orders Service** - микросервис заказов
3. **Admin Service** - микросервис панели управления

## Структура проекта

```
services/
├── docker-compose.yml  # Docker Compose конфигурация
├── products/           # Микросервис товаров
│   ├── Dockerfile
│   ├── entrypoint.sh
│   ├── package.json
│   ├── server.js      # Основной сервер
│   └── init-db.js     # Инициализация БД
├── orders/            # Микросервис заказов
│   ├── Dockerfile
│   ├── entrypoint.sh
│   ├── package.json
│   ├── server.js      # Основной сервер
│   └── init-db.js     # Инициализация БД
├── admin/             # Микросервис панели управления
│   ├── Dockerfile
│   ├── entrypoint.sh
│   ├── package.json
│   ├── server.js      # Основной сервер
│   └── init-db.js     # Инициализация БД
└── README.md
```

## Требования

- Node.js 14+ (для локального запуска)
- npm или yarn (для локального запуска)
- Docker и Docker Compose (для запуска в контейнерах)

## Запуск через Docker (рекомендуется)

```bash
# Из директории services/
cd services

# Собрать и запустить все сервисы
docker-compose up --build

# Запустить в фоновом режиме
docker-compose up -d --build

# Остановить сервисы
docker-compose down

# Просмотр логов
docker-compose logs -f products-service
docker-compose logs -f orders-service
docker-compose logs -f admin-service
```

После запуска:
- Products Service: http://localhost:3001
- Orders Service: http://localhost:3002
- Admin Service: http://localhost:3003

## Установка и запуск (локально)

### 1. Установка зависимостей

```bash
# Установка зависимостей для микросервиса товаров
cd products
npm install

# Установка зависимостей для микросервиса заказов
cd ../orders
npm install

# Установка зависимостей для микросервиса панели управления
cd ../admin
npm install
```

### 2. Инициализация баз данных

```bash
# Инициализация БД товаров (создаст таблицы и тестовые данные)
cd products
npm run init-db

# Инициализация БД заказов
cd ../orders
npm run init-db

# Инициализация БД администраторов
cd ../admin
npm run init-db
```

### 3. Запуск микросервисов

```bash
# Запуск микросервиса товаров (порт 3001)
cd products
npm start

# В новом терминале - запуск микросервиса заказов (порт 3002)
cd orders
npm start

# В новом терминале - запуск микросервиса панели управления (порт 3003)
cd admin
npm start
```

Или для разработки с автоперезагрузкой:
```bash
npm run dev
```

## API Endpoints

### Products Service (http://localhost:3001)

#### Категории
- `GET /api/v1/categories` - Получить все категории
- `GET /api/v1/categories/:id` - Получить категорию по ID
- `POST /api/v1/categories` - Создать категорию
- `PUT /api/v1/categories/:id` - Обновить категорию
- `DELETE /api/v1/categories/:id` - Удалить категорию

#### Товары
- `GET /api/v1/products` - Получить все товары (с фильтрацией, сортировкой, пагинацией)
- `GET /api/v1/products/:id` - Получить товар по ID
- `POST /api/v1/products` - Создать товар
- `PUT /api/v1/products/:id` - Обновить товар
- `DELETE /api/v1/products/:id` - Удалить товар
- `PATCH /api/v1/products/:id/stock` - Обновить остатки

#### Отзывы
- `GET /api/v1/products/:id/reviews` - Получить отзывы на товар
- `POST /api/v1/products/:id/reviews` - Создать отзыв

### Admin Service (http://localhost:3003)

#### Аутентификация
- `POST /api/v1/auth/login` - Вход в систему
- `POST /api/v1/auth/logout` - Выход из системы
- `POST /api/v1/auth/refresh` - Обновление токена
- `GET /api/v1/auth/me` - Получить информацию о текущем пользователе

#### Пользователи
- `GET /api/v1/users` - Получить всех пользователей
- `GET /api/v1/users/:id` - Получить пользователя по ID
- `POST /api/v1/users` - Создать пользователя
- `PUT /api/v1/users/:id` - Обновить пользователя
- `DELETE /api/v1/users/:id` - Удалить пользователя

#### Роли
- `GET /api/v1/roles` - Получить все роли
- `GET /api/v1/roles/:id` - Получить роль по ID
- `POST /api/v1/roles` - Создать роль
- `PUT /api/v1/roles/:id` - Обновить роль
- `DELETE /api/v1/roles/:id` - Удалить роль

#### Настройки
- `GET /api/v1/settings` - Получить все настройки
- `GET /api/v1/settings/:key` - Получить настройку по ключу
- `PUT /api/v1/settings/:key` - Обновить настройку

#### Логи активности
- `GET /api/v1/activity-logs` - Получить логи активности

### Orders Service (http://localhost:3002)

#### Заказы
- `POST /api/v1/orders` - Создать заказ
- `GET /api/v1/orders/:id` - Получить заказ по ID
- `GET /api/v1/orders/customer/:customerId` - Получить заказы клиента
- `PATCH /api/v1/orders/:id/status` - Обновить статус заказа
- `POST /api/v1/orders/:id/cancel` - Отменить заказ

#### Платежи
- `POST /api/v1/payments` - Обработать платеж
- `GET /api/v1/payments/:id` - Получить информацию о платеже
- `POST /api/v1/payments/refund` - Обработать возврат

#### Доставка
- `POST /api/v1/shipments` - Создать отправку
- `PATCH /api/v1/shipments/:id/status` - Обновить статус отправки
- `GET /api/v1/shipments/:id/track` - Отследить отправку

#### Администрирование
- `GET /api/v1/admin/orders` - Получить все заказы (admin)
- `GET /api/v1/admin/orders/stats` - Получить статистику заказов

### Health Check
- `GET /health` - Проверка работоспособности сервиса

## Примеры запросов

### Создание товара
```bash
curl -X POST http://localhost:3001/api/v1/products \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "LED-NEW-15W-E27",
    "name": "LED лампа Новая 15W E27",
    "slug": "led-lamp-new-15w-e27",
    "description": "Новая LED лампа",
    "price": 850.00,
    "category_id": 1,
    "brand": "LightFactory",
    "stock_quantity": 50,
    "specifications": [
      {"name": "Мощность", "value": "15", "unit": "Вт", "is_filterable": true}
    ]
  }'
```

### Создание заказа
```bash
curl -X POST http://localhost:3002/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 123,
    "customer_email": "test@example.com",
    "customer_first_name": "Иван",
    "customer_last_name": "Петров",
    "payment_method": "card",
    "items": [
      {"product_id": 1, "quantity": 2, "unit_price": 1250.00}
    ],
    "shipping_address": {
      "address_line_1": "ул. Тестовая, 1",
      "city": "Москва",
      "postal_code": "123456",
      "country": "Россия",
      "country_code": "RU"
    }
  }'
```

## База данных

Все три микросервиса используют SQLite для хранения данных. База данных создается автоматически при первом запуске.

### Products Service Database
- `categories` - категории товаров
- `products` - товары
- `product_specifications` - характеристики товаров
- `product_reviews` - отзывы
- `inventory_logs` - логи изменения остатков

### Orders Service Database
- `orders` - заказы
- `order_items` - позиции заказов
- `shipping_addresses` - адреса доставки
- `payments` - платежи
- `shipments` - отправки
- `order_status_history` - история статусов
- `order_notes` - заметки к заказам
- `refunds` - возвраты

### Admin Service Database
- `admin_users` - администраторы
- `admin_roles` - роли администраторов
- `admin_sessions` - сессии администраторов
- `system_settings` - настройки системы
- `activity_logs` - логи активности
- `audit_logs` - логи аудита
- `notifications` - уведомления

## Переменные окружения

### Products Service
- `PORT` - порт сервера (по умолчанию 3001)
- `DB_PATH` - путь к файлу SQLite (по умолчанию `./database.sqlite`)

### Admin Service
- `PORT` - порт сервера (по умолчанию 3003)
- `DB_PATH` - путь к файлу SQLite (по умолчанию `./database.sqlite`)
- `JWT_SECRET` - секретный ключ для JWT токенов
- `JWT_REFRESH_SECRET` - секретный ключ для refresh токенов

### Orders Service
- `PORT` - порт сервера (по умолчанию 3002)
- `DB_PATH` - путь к файлу SQLite (по умолчанию `./database.sqlite`)
- `PRODUCTS_SERVICE_URL` - URL микросервиса товаров (по умолчанию http://localhost:3001)

### Docker-специфичные
- `NODE_ENV` - окружение (development/production)

## Тестовые данные

При инициализации БД товаров создаются тестовые данные:
- 4 категории (LED лампы, Галогенные лампы, Энергосберегающие, Умные лампы)
- 3 товара с характеристиками
- 3 отзыва

При инициализации БД администраторов создаются тестовые данные:
- 3 роли (super_admin, admin, manager)
- 1 пользователь admin с паролем "admin"

### Пример входа в админ-панель
```bash
curl -X POST http://localhost:3003/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin"
  }'
```

## Интеграция между сервисами

Микросервис заказов интегрируется с микросервисом товаров:
- При создании заказа проверяется наличие товара и резервируется остаток
- При отмене заказа остатки возвращаются
- Получается актуальная информация о товарах

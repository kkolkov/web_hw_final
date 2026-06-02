# Запуск микросервисов через Docker

## Быстрый старт

```bash
# Из директории services/
cd d:\buy\services

# Собрать и запустить все сервисы
docker-compose up --build

# Запустить в фоновом режиме
docker-compose up -d --build

# Остановить сервисы
docker-compose down

# Остановить и удалить volumes (данные БД)
docker-compose down -v
```

## Что создано

- **products-service** → порт 3001
- **orders-service** → порт 3002
- Общая сеть `lightfactory-net` для взаимодействия контейнеров
- Volumes для сохранения SQLite БД между перезапусками

## Проверка работы

```bash
# Health check
curl http://localhost:3001/health
curl http://localhost:3002/health

# Список товаров
curl http://localhost:3001/api/v1/products

# Создать заказ
curl -X POST http://localhost:3002/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{"customer_id":1,"customer_email":"test@test.com","customer_first_name":"Test","customer_last_name":"User","payment_method":"card","items":[{"product_id":1,"quantity":1}]}'
```

## Команды Docker

```bash
# Посмотреть логи
docker-compose logs -f products-service
docker-compose logs -f orders-service

# Перезапустить один сервис
docker-compose restart products-service

# Пересобрать один сервис
docker-compose up --build products-service

# Войти в контейнер
docker exec -it products-service sh

# Список запущенных контейнеров
docker ps
```

## Структура

```
services/
├── docker-compose.yml      # Основной файл
├── .dockerignore          # Исключаемое из образа
├── products/
│   ├── Dockerfile
│   ├── server.js
│   ├── init-db.js
│   └── ...
└── orders/
    ├── Dockerfile
    ├── server.js
    ├── init-db.js
    └── ...
```

## Переменные окружения

| Переменная | Сервис | Описание |
|------------|--------|----------|
| `PORT` | оба | Порт сервера |
| `PRODUCTS_SERVICE_URL` | orders | URL для связи с products-service |
| `DB_PATH` | оба | Путь к SQLite файлу внутри контейнера |

## Примечания

- SQLite данные сохраняются в named volumes (`products_data`, `orders_data`)
- При первом запуске нужно инициализировать БД (скрипт init-db.js вызывается автоматически при создании контейнера)
- Контейнеры связаны через сеть `lightfactory-net`, обращаются друг к другу по имени сервиса

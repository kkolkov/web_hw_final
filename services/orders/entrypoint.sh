#!/bin/sh
set -e

# Путь к БД
DB_PATH=${DB_PATH:-/app/data/database.sqlite}

# Создаем директорию если не существует
mkdir -p $(dirname $DB_PATH)

# Инициализация БД (если файл не существует или пустой)
if [ ! -f "$DB_PATH" ] || [ ! -s "$DB_PATH" ]; then
    echo "Initializing database at $DB_PATH..."
    node init-db.js
else
    echo "Database already exists at $DB_PATH"
fi

# Запуск сервера
exec node server.js

FROM node:18-slim

# Установка build tools для нативных модулей (sqlite3)
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Копирование package.json (без node_modules - он в .dockerignore)
COPY package*.json ./

# Удаляем старый package-lock и node_modules если они есть
RUN rm -f package-lock.json && rm -rf node_modules

# Установка зависимостей (сборка sqlite3 внутри контейнера)
RUN npm install --production

# Копирование файлов приложения (node_modules исключается через .dockerignore)
COPY . .

# Создание директории для данных БД
RUN mkdir -p /app/data

# Делаем entrypoint исполняемым
RUN chmod +x entrypoint.sh

# Порт
EXPOSE 3001

# Команда запуска через entrypoint
ENTRYPOINT ["./entrypoint.sh"]

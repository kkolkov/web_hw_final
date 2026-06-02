FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --production

COPY . .

RUN chmod +x entrypoint.sh

EXPOSE 3003

CMD ["./entrypoint.sh"]
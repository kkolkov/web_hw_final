#!/bin/sh
set -e

if [ ! -f "database.sqlite" ]; then
  echo "Initializing database..."
  npm run init-db
fi

echo "Starting admin service..."
npm start
#!/bin/bash
set -e

echo "=== Congress Analysis Server ==="
echo "Starting at $(date)"

cd /app/backend

# Initialize DB if not exists
if [ ! -f congress.db ]; then
    echo "No DB found. Running seed..."
    node seed.js
    echo "DB initialized with sample data."
fi

# Start cron for scheduled scraping
service cron start
echo "Cron started for scheduled scraping."

# Start the Node.js server
echo "Starting server on port 3001..."
exec node server.js

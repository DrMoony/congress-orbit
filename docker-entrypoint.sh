#!/bin/bash
set -e

echo "=== Congress Orbit Server ==="
echo "Starting at $(date)"

cd /app/backend

# Download DB from GitHub Releases if not present
if [ ! -f congress.db ]; then
    echo "No DB found. Downloading from GitHub Releases..."
    DB_URL="https://github.com/DrMoony/congress-orbit/releases/download/v1.0.0/congress.db"
    curl -L -o congress.db "$DB_URL" 2>&1
    echo "DB downloaded ($(du -h congress.db | cut -f1))."
fi

# Start the Node.js server
echo "Starting server on port ${PORT:-3001}..."
exec node server.js

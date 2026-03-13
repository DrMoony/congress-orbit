#!/bin/bash
# Congress Orbit - Quick Setup
# Downloads pre-built database from GitHub Releases

set -e

REPO="drmoony/congress-orbit"
DB_PATH="backend/congress.db"

echo "=== Congress Orbit Setup ==="

# Install dependencies
echo "Installing backend dependencies..."
cd backend && npm install && cd ..
echo "Installing frontend dependencies..."
cd frontend && npm install && cd ..

# Download DB from latest release
if [ ! -f "$DB_PATH" ]; then
  echo "Downloading database from GitHub Releases..."
  gh release download --repo "$REPO" --pattern "congress.db" --dir backend/ 2>/dev/null || {
    echo ""
    echo "Auto-download failed. Please download manually:"
    echo "  https://github.com/$REPO/releases/latest"
    echo "  Place congress.db in backend/"
    echo ""
    echo "Or rebuild from scraped data:"
    echo "  cd backend && node import_scraped.js --fresh"
  }
else
  echo "Database already exists, skipping download."
fi

# Build frontend
echo "Building frontend..."
cd frontend && npx vite build && cd ..

echo ""
echo "=== Setup complete! ==="
echo "Start server: cd backend && node server.js"
echo "Open: http://localhost:3001"

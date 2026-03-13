# Congress Orbit

Korean medical conference analysis system — track speakers, societies, and research trends across 25+ years of KMA education data.

## Features

- **Full-text search** with medical synonym expansion (RxNorm + MeSH API)
- **Topic Rankings** — top speakers & societies for any topic, yearly trends
- **Speaker profiles** — presentation history, institution clustering, homonym detection
- **Korean name romanization** — search "홍길동" or "Hong Gil Dong"
- **575K+ sessions**, 267K+ speakers, 59K+ conferences (1999–2027)

## Quick Start

```bash
# 1. Install dependencies
cd backend && npm install && cd ../frontend && npm install && cd ..

# 2. Download pre-built database from Releases
# → https://github.com/drmoony/congress-orbit/releases/latest
# Place congress.db in backend/

# 3. Build & run
cd frontend && npx vite build && cd ../backend && node server.js
# Open http://localhost:3001
```

Or use the setup script: `bash setup.sh`

## Rebuilding the Database

If you have scraped JSON data in `backend/scrapers/data/`:

```bash
cd backend
node import_scraped.js --fresh
```

This imports all `kma_details_*.json` files and auto-generates English romanized names (`name_en`).

## Tech Stack

- **Frontend**: React 19 + Vite 7 + Tailwind CSS 4
- **Backend**: Express.js 5 + better-sqlite3 (ESM)
- **Theme**: StarCraft 1 inspired UI
- **APIs**: NLM RxNorm + MeSH for synonym expansion

## Project Structure

```
congress-orbit/
├── backend/
│   ├── server.js           # API server (Express)
│   ├── database.js         # SQLite schema
│   ├── synonyms.js         # Medical term synonyms (60+ groups)
│   ├── synonym_api.js      # RxNorm + MeSH API expansion
│   ├── korean_romanize.js  # Korean → English name romanization
│   └── import_scraped.js   # JSON → SQLite importer
├── frontend/
│   └── src/
│       ├── App.jsx          # React app (single file)
│       └── api.js           # API client
└── setup.sh                 # Quick setup script
```

## License

MIT

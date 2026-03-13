FROM node:20-slim

WORKDIR /app

# Install Python for scrapers
RUN apt-get update && apt-get install -y python3 python3-pip cron \
    && pip3 install --break-system-packages beautifulsoup4 requests lxml \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Backend
COPY backend/package.json backend/
RUN cd backend && npm install --production

# Copy backend source
COPY backend/ backend/

# Frontend (pre-built)
COPY frontend/dist/ frontend/dist/

# Scrapers
COPY backend/scrapers/ backend/scrapers/

# Cron job for weekly scraping
COPY cron/scrape-cron /etc/cron.d/scrape-cron
RUN chmod 0644 /etc/cron.d/scrape-cron && crontab /etc/cron.d/scrape-cron

# Entrypoint
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 3001

CMD ["/docker-entrypoint.sh"]

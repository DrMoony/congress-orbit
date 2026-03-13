FROM node:20-slim

RUN apt-get update && apt-get install -y curl && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Backend
COPY backend/package.json backend/package-lock.json backend/
RUN cd backend && npm install --production

# Copy backend source
COPY backend/*.js backend/

# Frontend (pre-built)
COPY frontend/dist/ frontend/dist/

# Entrypoint
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 3001

CMD ["/docker-entrypoint.sh"]

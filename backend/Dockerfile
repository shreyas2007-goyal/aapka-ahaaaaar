# Backend runs as the `backend` package (main.py imports backend.app.*),
# so the build context must be the PROJECT ROOT with this dockerfile:
#   docker build -f backend/Dockerfile -t aapka-aahar-backend .
FROM python:3.12-slim

WORKDIR /srv

RUN apt-get update && apt-get install -y --no-install-recommends     curl     && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend ./backend

# SQLite lives in a mounted volume so data survives rebuilds
ENV DATABASE_URL=sqlite:////srv/data/aapka_aahar.db
RUN mkdir -p /srv/data

EXPOSE 8001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
  CMD curl -sf http://localhost:8001/ || exit 1

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8001"]

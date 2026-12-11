#!/bin/bash
echo "Stopping Aapka Aahar processes on ports 3000 and 8001..."
lsof -ti:8001 | xargs kill -9 2>/dev/null || true
lsof -ti:3000 | xargs kill -9 2>/dev/null || true
docker compose down 2>/dev/null || true
echo "All services stopped."

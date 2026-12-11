#!/bin/bash
set -e

echo "========================================================"
echo "  AAPKA AAHAR -- 1-CLICK DOCKER DEPLOYMENT"
echo "  Predict the surplus. Rescue it in time."
echo "========================================================"

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

if ! command -v docker &> /dev/null; then
    echo "[ERROR] Docker is not installed. Please install Docker from https://www.docker.com/"
    echo "Or run './start_all.sh' for local execution without Docker."
    exit 1
fi

echo "Building and starting containers in background..."
docker compose up --build -d

echo ""
echo "========================================================"
echo "  AAPKA AAHAR IS RUNNING IN DOCKER!"
echo "  Frontend: http://localhost:3000"
echo "  Backend Core API: http://localhost:8001"
echo "  Swagger Docs: http://localhost:8001/docs"
echo "========================================================"
echo ""

if which xdg-open > /dev/null 2>&1; then
    xdg-open http://localhost:3000
elif which open > /dev/null 2>&1; then
    open http://localhost:3000
fi

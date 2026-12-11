#!/bin/bash
set -e

echo "========================================================"
echo "  STARTING AAPKA AAHAR ORCHESTRATION PLATFORM (Local)"
echo "  Predict the surplus. Rescue it in time."
echo "========================================================"

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

# 1. Setup Backend
echo "[1/2] Checking Python backend..."
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] Python 3 is required. Please install Python 3.10+."
    exit 1
fi

if [ ! -d "venv" ]; then
    echo "Creating python virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
pip install -q -r backend/requirements.txt

echo "Starting FastAPI backend on port 8001..."
python3 -m uvicorn backend.main:app --host 0.0.0.0 --port 8001 &
BACKEND_PID=$!

# 2. Setup Frontend
echo "[2/2] Checking Next.js frontend..."
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is required. Please install Node.js 18+."
    kill $BACKEND_PID 2>/dev/null || true
    exit 1
fi

cd frontend
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi

echo "Starting Next.js frontend on port 3000..."
npm run dev &
FRONTEND_PID=$!

cd ..

echo ""
echo "========================================================"
echo "  SERVICES RUNNING!"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8001"
echo "  Docs:     http://localhost:8001/docs"
echo "========================================================"
echo "Press Ctrl+C to stop all services."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; exit" INT TERM
wait

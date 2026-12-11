#!/bin/bash
echo "Stopping Aapka Aahar Docker containers..."
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
docker compose down
echo "Containers stopped."

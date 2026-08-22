#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "[vectra-viewer] startup script for Ubuntu 20.04"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed."
  echo "        Install Node.js 22 LTS, then run this script again."
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] npm command is not available."
  echo "        Reinstall Node.js 22 LTS, then run this script again."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "[INFO] Installing dependencies first time only..."
  npm install
fi

PORT="${PORT:-5173}"
if command -v xdg-open >/dev/null 2>&1; then
  (sleep 2; xdg-open "http://localhost:${PORT}" >/dev/null 2>&1 || true) &
fi

echo "[INFO] Starting dev server on http://localhost:${PORT}"
exec npm run dev -- --host 0.0.0.0 --port "${PORT}"

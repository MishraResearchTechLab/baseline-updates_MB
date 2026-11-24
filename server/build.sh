#!/usr/bin/env bash
# Render (or local) build: install Node, build Vite dashboard, install Python deps.
#
# This is the non-Docker version of the Dockerfile build. render.yaml uses the
# Dockerfile, so Render does not call this script today. Use it on a Linux
# machine or a native (non-Docker) Render service.
#
# Steps: install Node 20 if node is missing or older than 18 (needs apt and
# root), run `npm ci` and `npm run build:static` in dashboard/ with
# VITE_BASE_PATH=/, check that dist/index.html exists, then pip install
# server/requirements.txt. After this, start the server with the Procfile
# command from the repo root. Run it as: bash server/build.sh
set -euo pipefail

# This script lives in <repo>/server/; ROOT is the repo root.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Installing Node.js 20 (if needed)"
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v 2>/dev/null | sed 's/^v//' | cut -d. -f1)" -lt 18 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

echo "==> Node $(node -v) / npm $(npm -v)"

echo "==> Building dashboard (static)"
cd dashboard
npm ci
export VITE_DATA_MODE=static
export VITE_BASE_PATH=/
npm run build:static

if [[ ! -f dist/index.html ]]; then
  echo "ERROR: dashboard/dist/index.html was not created" >&2
  exit 1
fi
echo "==> Built dashboard/dist ($(du -sh dist | cut -f1))"
cd "$ROOT"

echo "==> Installing Python dependencies"
python -m pip install --upgrade pip
python -m pip install -r server/requirements.txt

echo "==> Build complete"

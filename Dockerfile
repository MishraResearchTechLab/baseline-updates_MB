# Build Vite dashboard, then serve with gunicorn + Flask/WhiteNoise.
#
# Used by Render (render.yaml points here). Two stages:
#   1. "frontend" (Node 20): npm ci, then build dashboard/ into dashboard/dist
#      with VITE_BASE_PATH=/ so asset and JSON URLs start at the site root.
#   2. Python 3.12: install Flask, gunicorn, WhiteNoise, copy server/app.py and
#      the built dist folder, run gunicorn on $PORT (10000 if unset).
# The MATLAB model (model/) is excluded by .dockerignore; the
# image only carries the built site. JSON comes from dashboard/public/data/.

FROM node:20-bookworm-slim AS frontend
WORKDIR /app/dashboard
# Copy the lockfile alone first so the npm ci layer is cached until it changes.
COPY dashboard/package.json dashboard/package-lock.json ./
RUN npm ci
COPY dashboard/ ./
ENV VITE_DATA_MODE=static
ENV VITE_BASE_PATH=/
# Fail the image build if Vite did not produce dist/index.html.
RUN npm run build:static \
  && test -f dist/index.html

FROM python:3.12-slim-bookworm
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY server/requirements.txt server/requirements.txt
RUN pip install --no-cache-dir -r server/requirements.txt

# app.py looks for ../dashboard/dist, so keep the repo layout: /app/server and /app/dashboard/dist.
COPY server/app.py server/app.py
COPY --from=frontend /app/dashboard/dist ./dashboard/dist

EXPOSE 10000
CMD gunicorn --chdir server app:app --bind 0.0.0.0:${PORT:-10000} --workers 2 --timeout 120

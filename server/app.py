"""WSGI app for Render: serve the static Vite build from <repo>/dashboard/dist.

This file has no model code and no API. It only hands the built dashboard
(HTML, JS, CSS, JSON under data/, images under img/) to the browser.

Who runs it:
- Dockerfile (second stage) starts it with gunicorn: ``gunicorn --chdir server app:app``.
- Procfile (repo root) has the same gunicorn command for hosts that read a Procfile.
- ``python server/app.py`` runs Flask's dev server on $PORT (default 10000).

dashboard/dist must exist first. Build it with
``cd dashboard && VITE_DATA_MODE=static VITE_BASE_PATH=/ npm run build:static``.
VITE_BASE_PATH must be "/" here because this app serves the site at the root.
"""

from __future__ import annotations

import os
from pathlib import Path

from flask import Flask, abort, send_from_directory
from whitenoise import WhiteNoise

# This file lives in <repo>/server/, so the repo root is one level up.
DIST_DIR = Path(__file__).resolve().parent.parent / "dashboard" / "dist"

app = Flask(__name__, static_folder=None)


@app.get("/")
def index():
    """Return index.html, or a 503 with build instructions if dist is missing."""
    if not (DIST_DIR / "index.html").is_file():
        abort(
            503,
            description=(
                "dashboard/dist is missing. Build with: "
                "cd dashboard && VITE_DATA_MODE=static VITE_BASE_PATH=/ npm run build:static"
            ),
        )
    return send_from_directory(DIST_DIR, "index.html")


@app.get("/<path:path>")
def spa(path: str):
    """Serve built assets; fall back to index.html for client-side routes."""
    target = (DIST_DIR / path).resolve()
    # Refuse paths that resolve outside dist (for example ../../etc/passwd).
    try:
        target.relative_to(DIST_DIR.resolve())
    except ValueError:
        abort(404)
    if target.is_file():
        return send_from_directory(DIST_DIR, path)
    # Not a real file: return the app shell so a browser refresh still loads React.
    if (DIST_DIR / "index.html").is_file():
        return send_from_directory(DIST_DIR, "index.html")
    abort(404)


# WhiteNoise serves hashed assets efficiently; unknown paths fall through to Flask.
app.wsgi_app = WhiteNoise(app.wsgi_app, root=str(DIST_DIR), index_file=True)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "10000"))
    app.run(host="0.0.0.0", port=port)

# server/ — hosting for Render (layer 4)

This is not an API backend. `app.py` is a small Flask app that serves the built dashboard (`../dashboard/dist`). It has no model code and no endpoints that compute anything.

| File | What it does |
| --- | --- |
| `app.py` | Serves `dashboard/dist`. Real files go through WhiteNoise; any other path returns `index.html` so refreshing a page still works. |
| `requirements.txt` | Flask, gunicorn, WhiteNoise. |
| `build.sh` | Non-Docker build: installs Node if needed, builds the dashboard, pip-installs the requirements. Run as `bash server/build.sh` from anywhere. |

The deployment files that hosts expect at the repo root stay there: `Dockerfile` and `render.yaml` (Render), `Procfile` and `runtime.txt` (Procfile-based hosts), and `.github/workflows/deploy-pages.yml` (GitHub Pages, which does not use this folder at all).

Run locally after building the dashboard:

```bash
cd dashboard && VITE_DATA_MODE=static VITE_BASE_PATH=/ npm run build:static && cd ..
pip install -r server/requirements.txt
python server/app.py        # or: gunicorn --chdir server app:app
```

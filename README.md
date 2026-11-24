# Vidalia onion E. coli QMRA dashboard

This folder is the UGA FMRA Lab decision-support dashboard for a generic *E. coli* quantitative microbial risk assessment (QMRA) of preharvest Vidalia onion production in the southeastern United States.

The browser does not run the model. MATLAB runs the Monte Carlo offline and writes JSON. The React app fetches those files from `dashboard/public/data/` and draws the charts. There is no FastAPI server and no request that recomputes a scenario.

Live site: https://monishbajaj.github.io/baseline-updates/

Repository: https://github.com/MonishBajaj/baseline-updates

## Read this first

| Document | What it answers |
| --- | --- |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | What each page does, how to run the app, how to replace results |
| [docs/HOW_DATA_MOVES.md](docs/HOW_DATA_MOVES.md) | The path from a MATLAB variable to a chart, including every fetch |
| [docs/DATA_FILES.md](docs/DATA_FILES.md) | Every JSON file, the setting stored inside it, and filename mismatches |
| [docs/FILE_CATALOG.md](docs/FILE_CATALOG.md) | What each source file is responsible for |
| [docs/KNOWLEDGE_TRANSFER.md](docs/KNOWLEDGE_TRANSFER.md) | Tech stack per task, how the team works, recipes, open issues |
| [dashboard/README.md](dashboard/README.md) | Frontend scripts, env vars, and the static-data contract |

`Vidalia-Onion-Project-Guide.zip` in this folder is the whole project in one folder (guides, commented source, MATLAB scripts and dashboard JSON) without `node_modules/`, `dist/` or git history. Send it to someone who needs to understand the project without cloning the repo.

## Run locally

You need Node.js 20.19+ or 22.12+ (Vite 8 and Oxlint refuse older versions) and npm. Python is only required if you want to serve the production build the way Render does.

```bash
cd dashboard
cp .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173/

`.env.example` sets `VITE_DATA_MODE=static`. Leave it that way. `VITE_DATA_MODE=api` is not implemented.

A production-shaped build, served by Vite's preview server at the site root:

```bash
cd dashboard
VITE_DATA_MODE=static VITE_BASE_PATH=/ npm run build:static
npm run preview
```

GitHub Pages is hosted under `/baseline-updates/`, so a local copy of that build uses a different base path:

```bash
VITE_DATA_MODE=static VITE_BASE_PATH=/baseline-updates/ npm run build:static
npm run preview -- --base /baseline-updates/
```

## Where the numbers come from

`Updated_Baseline.m` (repo root) is the single-scenario model. Change one switch near the top, run it in MATLAB from the repo root, and it writes one JSON into `export/` and copies that file into `dashboard/public/data/`. The automatic filename is not always the name the dashboard fetches. See [docs/DATA_FILES.md](docs/DATA_FILES.md) before you replace a file.

`new_scenario/Scenario_Updated.m` writes the sensitivity and prevalence sweeps (`scenarios.json`, two intensity files, three prevalence files) into `export/` next to the working directory. It does not copy them into `dashboard/public/data/`. Copy those six files yourself.

`default_baseline.m` is an older script. It still has a direct irrigation-to-onion route. `Updated_Baseline.m` sends every source through soil first. The dashboard types match the newer export.

## Deploy

GitHub Actions (`.github/workflows/deploy-pages.yml`) builds the dashboard with `VITE_BASE_PATH=/baseline-updates/` and publishes `dashboard/dist` to GitHub Pages.

Render (`render.yaml`, `Dockerfile`) builds the same static app with `VITE_BASE_PATH=/` and serves `dashboard/dist` with gunicorn, Flask, and WhiteNoise (`app.py`). `build.sh` is the non-Docker equivalent of that build.

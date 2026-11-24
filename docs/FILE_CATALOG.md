# File catalog

Every tracked file in the repository and what it is responsible for. Paths are relative to the repository root. Each source file also opens with a comment block that says the same thing in shorter form, so you can start from either place.

How the pieces connect: MATLAB scripts write JSON. The JSON sits in `dashboard/public/data/`. The React app fetches it once at startup and draws charts. GitHub Pages or Render serves the built app. The full path, step by step, is in [HOW_DATA_MOVES.md](HOW_DATA_MOVES.md).

## Folder map

The top-level folders follow the four layers. Each file below belongs to exactly one of them.

| Folder | Layer | What lives there |
| --- | --- | --- |
| `model/` | 1. Model (offline "backend") | MATLAB scripts, their run outputs (`export/`, `figures/`, ignored by git) and old JSON dumps |
| `dashboard/public/data/` | 2. Data (the contract) | The JSON the model writes and the frontend reads |
| `dashboard/` (everything else) | 3. Frontend | React app, build and lint config |
| `server/` | 4. Hosting | `app.py` static file server, its Python requirements, the non-Docker build script |
| repo root | 4. Hosting | Only files a host requires at the root: `Dockerfile`, `render.yaml`, `Procfile`, `runtime.txt`, `.github/` |
| `scripts/`, `docs/` | Tooling and documentation | One-off JSON patch script; these guides |

There is no API backend. `server/app.py` hands out the built files and computes nothing.

## Model (MATLAB, `model/`)

| File | Responsible for |
| --- | --- |
| `model/Updated_Baseline.m` | The single-scenario Monte Carlo model (1000 iterations, `rng(1)`, 58,080 plants on 1 acre). Every source goes into soil first, then onto the onion from bulbing to harvest. You change one manual switch in Section 1 and run it from any folder (paths are built from the script's location). It writes `model/export/<name>.json`, copies the same file to `dashboard/public/data/`, and saves figures to `model/figures/png` and `model/figures/fig`. Its output feeds the Baseline page and Scenario Comparison. The file name it picks is not always the name the dashboard fetches; see [DATA_FILES.md](DATA_FILES.md). |
| `model/Scenario_Updated.m` | The multi-level runs. It repeats the field and soil model, then writes `scenarios.json` (Section 12), the two intensity sweeps at 20% to 200% (Section 13) and the three prevalence sweeps at 0% to 100% (Section 14) into `model/export/`. It does not copy into the dashboard. Its output feeds the two Sensitivity pages. |
| `model/legacy/default_baseline.m` | The older single-scenario script, kept for reference. It still has a direct irrigation-to-onion route, has fewer switches, and writes only `export/baseline.json`. Do not use its output for the dashboard. |

## Data on disk

| Path | Responsible for |
| --- | --- |
| `dashboard/public/data/*.json` | The 19 single-scenario files plus `scenarios.json` and the five sweep files. These are the only numbers the dashboard shows. One row per file in [DATA_FILES.md](DATA_FILES.md). |
| `dashboard/public/data/export_fin_Sensitivity/*.json` | Fallback copies of the six `Scenario_Updated.m` files with the `_pond_well_50pct` suffix. The loader uses one only when the unsuffixed file in `public/data/` fails to load. Today each is byte-identical to its unsuffixed twin. |
| `model/old_exports/export/baseline.json` | An earlier `Updated_Baseline.m` dump. The app does not fetch it. |
| `model/old_exports/export (2)/*.json` | Earlier baseline, deer, boar and no-runoff dumps. The app does not fetch them. `scripts/patch-median-onion-json.mjs` still patches this folder. |
| `dashboard/public/img/Model Field Structure.png`, `Onion Production Calendar.png` | The two figures on the Overview page. |
| `dashboard/public/img/vidalia-onion-fields.jpeg`, `gemini-onion-fields.jpeg` | Photos in the public folder. No page uses them. |
| `dashboard/public/favicon.svg`, `icons.svg` | Vite template icons. `index.html` and the components do not link them. |

## Dashboard entry and global setup

| File | Responsible for |
| --- | --- |
| `dashboard/index.html` | The HTML shell. It holds `<div id="root">` and loads `src/main.tsx`. Vite rewrites the script tag to the hashed bundle at build time. |
| `dashboard/src/main.tsx` | The browser entry point. It imports `index.css` and renders `<App />` inside React `StrictMode`. Under `npm run dev`, StrictMode runs effects twice, so each JSON request shows up twice in the network tab. |
| `dashboard/src/App.tsx` | The root component. It calls `loadData()` once, shows the spinner until it settles, shows an error panel if `baseline_fin.json` failed, and otherwise draws the Header, the Sidebar and the page picked by `activeTab`. |
| `dashboard/src/index.css` | Global styles. It loads Tailwind v4, defines the UGA color tokens (`bg-uga-red` and the rest), and sets the root font size to 20px, so every rem-based size is 25% larger than the Tailwind defaults. |

## Data contracts and state

| File | Responsible for |
| --- | --- |
| `dashboard/src/types/index.ts` | TypeScript shapes for every JSON export (`BaselineData`, `ScenariosData`, `IntensityData`, `PrevalenceData`) and for the farm-characteristics settings. Field names must match the MATLAB struct fields. Nothing validates the JSON at runtime, so a renamed MATLAB field shows up as a blank chart, not an error. |
| `dashboard/src/store/dataStore.ts` | Zustand store that fetches all JSON once at startup and holds it: `scenarioCache`, `baseline`, `scenarios` and the five sweep slots. Only `baseline_fin.json` is required. `getScenarioData` turns a farm selection into a cached file. App, the Sidebar and every data page read it. |
| `dashboard/src/store/scenarioStore.ts` | Zustand store for UI state: `activeTab` (which page is open) and `farmCharacteristics` (the scenario explorer selection). `setFarmCharacteristic` resets the other eight settings to `DEFAULT_FARM_CHARACTERISTICS`, so only one setting can differ from baseline. `source`, `levelIdx` and `activeWildlifeParameter` are never read. |
| `dashboard/src/constants/index.ts` | Fixed values: field facts for the sidebar footer, threshold labels, keys and colors, the sweep color ramps, `MONTH_LABELS` and `MONTH_TICKS`, `HARVEST_INDICES` (6 to 10, January to May in a July-start year) and `PREVALENCE_LOD` (10 CFU). `LEVELS_10`, `BASELINE_LEVEL_IDX` and `THRESHOLDS` are never read. |

## Library helpers (`dashboard/src/lib/`)

| File | Responsible for |
| --- | --- |
| `scenarioFiles.ts` | `SCENARIO_JSON_FILES`, the 19 single-scenario names fetched at startup, and `resolveScenarioFilename`, which maps a selection with at most one change to a filename. The 25% and 75% irrigation buttons are swapped here (each loads the other's file). Used by `dataStore` and BaselinePage. |
| `baselineScenarios.ts` | The grouped menu of single-setting scenarios for Scenario Comparison, its only user. Each filename here must also be in `SCENARIO_JSON_FILES`, or the card has no data. |
| `sensitivityFiles.ts` | The first-choice and fallback (`export_fin_Sensitivity/..._pond_well_50pct.json`) names for the five sweep files, and the URL builder for the fallback path. Used by `dataStore`. |
| `sensitivitySweeps.ts` | The five sweep definitions and helpers (`buildSweep`, `dailyRow`, `monthThreshRow`, `referenceIndex`, `colorsForSweep`) that pull one level out of a sweep file. The reference level is the `100%` label: index 4 in intensity files, the last index in prevalence files. Used by SensitivityPage and ComparisonPage. |
| `summaryMetrics.ts` | The two harvest KPIs: median onion-surface CFU and percent of onions at or above 10 CFU. It uses the values in `summary` when present and rebuilds them from `histograms.combinedLog10` otherwise. Used by BaselinePage and ScenarioComparisonPage. |
| `publicUrl.ts` | `withBase()` puts the deployment base path (`/` or `/baseline-updates/`) in front of every JSON and image URL. `isStaticDataMode()` is defined and never called. |
| `eColi.tsx` | `withItalicEColi()` italicizes "E. coli" inside plain strings. Used by Header, Card, MetricCard, SourceDonut, IntroductionPage and ScenarioComparisonPage. |
| `utils.ts` | `cn()` merges Tailwind class names (most components use it). `log10p1()` is the y-axis transform for the soil charts. `formatNumber`, `formatCompact` and `formatPct` are unused. |

## Pages (`dashboard/src/pages/`)

| File | Sidebar label | Responsible for |
| --- | --- | --- |
| `IntroductionPage.tsx` | Overview | The first page after load or refresh. Scope text, the indicator-organism note, the two figures from `public/img/`, and the limitations statement. No simulation data. |
| `BaselinePage.tsx` | Baseline & Scenarios | Maps the scenario explorer selection to one cached JSON and shows the two harvest KPIs, the source split, the `daily.p50` soil line, and the January to May threshold bars. The takeaway text always calls irrigation the main source. |
| `SensitivityPage.tsx` | Sensitivity Analysis | One of the five sweeps at one slider level, against that sweep's `100%` reference. Shows the soil line, `harvestDay.median` (a soil value, not the onion-surface KPI) and harvest bars. Opens on wildlife intensity. A sweep whose file did not load has a disabled button. |
| `ComparisonPage.tsx` | Sensitivity Analysis Comparison | Up to four sweep-and-level pairs on one soil chart, with a harvest-day soil CFU card and harvest bars per pair. Starts with the four non-combined sweeps at their reference level. Card state is local. |
| `ScenarioComparisonPage.tsx` | Scenario Comparison | Up to four single-setting farm scenarios from `scenarioCache`, picked from the menus in `baselineScenarios.ts`. One soil chart, plus an onion-surface KPI and harvest bars per scenario. Starts with Baseline, Poultry litter, Deer and No runoff. Colors follow card position. |
| `ReferencesPage.tsx` | Model & Data Sources | A heading and one line. The citation list is not written yet. |
| `AwaitingDataPage.tsx` | (none) | Placeholder that lists missing JSON files and says to run `Scenario_Updated.m`. Nothing mounts it. |

## Components (`dashboard/src/components/`)

| File | Responsible for |
| --- | --- |
| `FarmCharacteristics.tsx` | The scenario explorer panel on the Baseline page: category tabs, parameter tabs and pill buttons for each farm setting. Each click writes one setting to the scenario store, which resets every other setting. The feral swine button stores `pig`, and the water-quality buttons store `fda_approved`, `non_fda_approved` and `unmanaged`. |
| `layout/Header.tsx` | The fixed red top bar with the lab name and dashboard title. Static, no data. |
| `layout/Sidebar.tsx` | Page navigation (writes `activeTab`). Shows a yellow dot on the two sensitivity tabs when any sweep file is missing. The footer prints the field facts and the iteration count from `baseline_fin.json`. |
| `charts/YearRoundLineChart.tsx` | One or more 365-day soil CFU lines (usually `daily.p50`) on a log10(CFU + 1) axis, with month ticks from July. Each line's label is also its data key, so labels must be unique. Used by all four results pages. |
| `charts/HarvestBarChart.tsx` | Grouped bars of percent of onions above 1, 5, 10 and 20 CFU for January to May, read from rows 6 to 10 of `thresholdByMonth.meanPct`. Used by all four results pages. |
| `charts/ChartLegend.tsx` | A fixed-order legend for HarvestBarChart, because Recharts does not keep the threshold order on its own. |
| `charts/SourceDonut.tsx` | The irrigation, wildlife and carryover shares of harvest onion-surface CFU, drawn as a horizontal stacked bar of `<div>`s (the name is historical). Carryover is hidden under 0.5%. Used only by BaselinePage. |
| `charts/PercentileBandChart.tsx` | A median line with a shaded 25th to 75th percentile band. No page uses it. |
| `ui/Card.tsx` | The Card, CardHeader, CardTitle, CardSubtitle and CardContent pieces used across the app. CardTitle and CardSubtitle italicize "E. coli" when their child is a plain string. |
| `ui/MetricCard.tsx` | A KPI tile: label, value, unit, optional percent change versus baseline (red when positive, green otherwise) and subtext. Used by all four results pages. |
| `ui/InsightBox.tsx` | A callout with a red left border for takeaway text. Used by the Sensitivity, Sensitivity Comparison and Scenario Comparison pages. |
| `ui/Badge.tsx` | A pill label with five color variants. No page uses it. |
| `ui/ScenarioChartShell.tsx` | A titled card with a dashed placeholder when it has no children. No page uses it. |

## Dashboard build and tooling

| File | Responsible for |
| --- | --- |
| `dashboard/package.json` | npm scripts (`dev`, `build`, `build:static`, `preview`, `lint`) and dependencies: React 19, Recharts, Zustand, Tailwind v4, Vite 8, TypeScript, Oxlint. `build` and `build:static` are the same command. |
| `dashboard/package-lock.json` | Exact dependency versions. `npm ci` installs from it in CI and Docker. |
| `dashboard/vite.config.ts` | Vite config: `base` from `VITE_BASE_PATH` (default `/`), the React and Tailwind plugins, and the `@` alias for `src/`. |
| `dashboard/tsconfig.json` | Points at the two configs below. Emits nothing. |
| `dashboard/tsconfig.app.json` | Type-check settings for `src/`, including the `@/*` path alias and `noUnusedLocals`, which fails the build on an unused import. |
| `dashboard/tsconfig.node.json` | Type-check settings for `vite.config.ts` only. |
| `dashboard/.oxlintrc.json` | Lint rules for `npm run lint` (React hooks rules, component export rule). |
| `dashboard/.env.example` | Template for `.env`. `VITE_DATA_MODE=static` (the only mode that works) and an optional `VITE_BASE_PATH`. |
| `dashboard/.gitignore` | Keeps `node_modules`, `dist`, `.env` files and the local `Img/` copy out of git. |
| `dashboard/README.md` | Frontend scripts, environment variables and the layout of `src/`. |

## Hosting and deployment (`server/` and repo root)

| File | Responsible for |
| --- | --- |
| `.github/workflows/deploy-pages.yml` | On every push to `main` (or a manual run), builds the dashboard with `VITE_BASE_PATH=/baseline-updates/` and publishes `dashboard/dist` to GitHub Pages. |
| `render.yaml` | Render blueprint: one free Docker web service built from `./Dockerfile`, on port 10000. |
| `Dockerfile` | Two-stage image for Render. Node 20 builds `dashboard/dist` with `VITE_BASE_PATH=/`. Python 3.12 then runs `server/app.py` under gunicorn (`--chdir server`). |
| `.dockerignore` | Leaves `model/`, `docs/`, `node_modules`, `dist` and `.env` files out of the Docker build. |
| `server/app.py` | A small Flask app that serves `dashboard/dist`. Real files go through WhiteNoise, and any other path returns `index.html`. Returns 503 with build instructions if `dist` is missing. No model code and no API. |
| `server/requirements.txt` | Python packages for `server/app.py`: Flask, gunicorn, WhiteNoise. |
| `runtime.txt` | Python version pin (3.12.8) for hosts that read it at the root. The Dockerfile sets its own Python image. |
| `Procfile` | The gunicorn start command (`--chdir server app:app`) for hosts that read a Procfile. Stays at the root because hosts look for it there. |
| `server/build.sh` | The non-Docker version of the Dockerfile build: install Node if needed, build the dashboard, pip install. `render.yaml` uses Docker, so Render does not call it today. |

## Scripts and repository files

| File | Responsible for |
| --- | --- |
| `scripts/patch-median-onion-json.mjs` | One-off migration for old JSON that had only a soil `medianCFU`. It rebuilds the onion-surface median from `histograms.combinedLog10` and writes `medianSoilCFU`, `medianOnionCFU` and an updated `medianCFU` in place. Run with `node scripts/patch-median-onion-json.mjs`. New `Updated_Baseline.m` exports do not need it. |
| `README.md` | Project summary, local run commands, where the numbers come from, and deploy notes. |
| `docs/README.md` | Reading order for the guides. |
| `docs/USER_GUIDE.md` | What each page shows, the farm defaults, the model switches, and how to put a new MATLAB run on screen. |
| `docs/HOW_DATA_MOVES.md` | The path from a MATLAB variable to a chart, with every fetch listed. |
| `docs/DATA_FILES.md` | Every JSON file, the setting recorded inside it, and where file names and buttons do not match. |
| `docs/FILE_CATALOG.md` | This file. |
| `docs/KNOWLEDGE_TRANSFER.md` | Handover notes: tools per stage, team workflow, open issues. |
| `model/README.md`, `server/README.md` | One-screen summaries of those two folders. |
| `docs/KNOWLEDGE_TRANSFER.md` | The handover: tools used for each task, versions, how the team works, recipes for common changes, and open issues. |
| `.gitignore` | Keeps dependencies, build output, secrets, MATLAB scratch files and run outputs (`model/export/`, `model/figures/`), editor folders and `dashboard/Img/` out of git. |

## Folders that are not tracked

These can exist on your machine and are ignored by git.

| Folder | What it is |
| --- | --- |
| `dashboard/node_modules/` | Installed npm packages. Recreate with `npm ci`. |
| `dashboard/dist/` | Build output from `npm run build`. Flask serves it in production. Editing it has no effect on the next build. |
| `dashboard/Img/` | A local copy of images. The app serves `dashboard/public/img/` only. |

The two current MATLAB scripts also create `model/export/`, `model/figures/png/` and `model/figures/fig/`, plus the carryover fits `model/*.mat`. `.gitignore` lists all of them, so a model run does not show up in `git status`; only the copy in `dashboard/public/data/` does. `model/legacy/default_baseline.m` still writes `export/` and `figures/` under whatever folder MATLAB is in.

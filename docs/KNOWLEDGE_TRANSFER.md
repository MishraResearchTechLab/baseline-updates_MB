# Knowledge transfer

This is the handover document for the Vidalia onion *E. coli* QMRA dashboard. It covers the tools used at each stage, how the stages connect, how the team works day to day, and what a new owner should fix or watch. The other guides go deeper on single topics:

- [USER_GUIDE.md](USER_GUIDE.md): what each page shows and how to put a new run on screen
- [HOW_DATA_MOVES.md](HOW_DATA_MOVES.md): every step from a MATLAB variable to a pixel
- [DATA_FILES.md](DATA_FILES.md): every JSON file and the setting inside it
- [FILE_CATALOG.md](FILE_CATALOG.md): every file in the repository

## 1. The system in one picture

```
 MATLAB (desktop, offline)                    Git + GitHub                   Hosting
 ┌──────────────────────────┐   JSON files   ┌──────────────────┐  push to   ┌────────────────────────────┐
 │ model/Updated_Baseline.m │──────────────► │ dashboard/public/│  main      │ GitHub Actions → GitHub    │
 │   one farm setting/run   │  (copied by    │   data/*.json    │──────────► │ Pages (/baseline-updates/) │
 │ model/Scenario_Updated.m │   script or    │                  │            ├────────────────────────────┤
 │   sweeps, 6 files        │   by hand)     │ React source     │──────────► │ Render: Docker → gunicorn  │
 └──────────────────────────┘                └──────────────────┘            │ + Flask + WhiteNoise (/)   │
                                                                             └─────────────┬──────────────┘
                                                                                           │ static files
                                                                                           ▼
                                                              Browser: React app fetches every JSON once (GET),
                                                              keeps it in memory, draws charts with Recharts
```

Three facts explain most of the design:

1. The model runs only in MATLAB, on someone's computer. Nothing on the server or in the browser computes a scenario.
2. Results travel as files. MATLAB writes JSON, the JSON is committed to git, and the build copies it into the website. No database, no API, no upload.
3. The website is static. Any host that can serve files can run it. Two hosts are set up: GitHub Pages and Render.

### 1.1 Where each layer lives

The folders follow the four layers, so "is this frontend or backend?" has a one-word answer for every file.

| Layer | Folder | Language / tool | Runs where | Talks to |
| --- | --- | --- | --- | --- |
| 1. Model (the offline "backend") | `model/` | MATLAB | A modeller's desktop, by hand | Writes JSON files to `model/export/` and `dashboard/public/data/` |
| 2. Data (the contract) | `dashboard/public/data/` | JSON | Committed in git, copied into the site at build time | Read by the frontend with `GET` |
| 3. Frontend | `dashboard/` | TypeScript, React, Vite | The visitor's browser | Reads layer 2 only |
| 4. Hosting | `server/` + root files (`Dockerfile`, `render.yaml`, `Procfile`, `runtime.txt`, `.github/`) | Python (Flask, gunicorn), Docker, GitHub Actions | Render and GitHub Pages | Hands the built files to the browser; computes nothing |
| Tooling | `scripts/`, `docs/` | Node.js, Markdown | Developer machine | One-off JSON repair; these guides |

If someone asks for "the backend": there is no API server. The model is the backend, and it runs in MATLAB before deployment, not per request. `server/app.py` only serves files.

## 2. Stack by task

| Task | Tool | Version in this repo | Where |
| --- | --- | --- | --- |
| Monte Carlo model | MATLAB | R2021a or newer required (see 3.1) | `model/Updated_Baseline.m`, `model/Scenario_Updated.m` |
| Random draws and percentiles | MATLAB Statistics and Machine Learning Toolbox | any version matching MATLAB | `unidrnd`, `betarnd`, `makedist`, `random`, `prctile` |
| Model output format | JSON via MATLAB `jsonencode` | | `model/export/`, `dashboard/public/data/` |
| Model figures | MATLAB `exportgraphics` (PNG, 150 dpi) and `savefig` (FIG) | | `model/figures/png`, `model/figures/fig` |
| JSON repair script | Node.js (ES module) | Node 20.11+ | `scripts/patch-median-onion-json.mjs` |
| UI framework | React | 19.2.7 | `dashboard/src/` |
| Language | TypeScript | 6.0.3 | `dashboard/src/`, `tsconfig.*.json` |
| Bundler and dev server | Vite | 8.1.4 | `dashboard/vite.config.ts` |
| React plugin for Vite | @vitejs/plugin-react | 6.0.3 | `vite.config.ts` |
| Styling | Tailwind CSS v4 with @tailwindcss/vite | 4.3.2 | `dashboard/src/index.css` |
| Class-name helpers | clsx 2.1.1, tailwind-merge 3.6.0 | | `src/lib/utils.ts` (`cn()`) |
| App state | Zustand | 5.0.14 | `src/store/dataStore.ts`, `src/store/scenarioStore.ts` |
| Charts | Recharts | 3.9.2 | `src/components/charts/` |
| Icons | lucide-react | 1.24.0 | Sidebar, BaselinePage, the two comparison pages |
| Linting | Oxlint | 1.73.0 | `dashboard/.oxlintrc.json` |
| Package manager | npm, with `package-lock.json` | | `dashboard/` |
| Source control | Git, GitHub | | `github.com/MonishBajaj/baseline-updates` |
| CI/CD for Pages | GitHub Actions | checkout@v4, setup-node@v4, upload-pages-artifact@v3, deploy-pages@v4 | `.github/workflows/deploy-pages.yml` |
| Second host | Render (Docker web service, free plan) | | `render.yaml`, `Dockerfile` |
| Container | Docker, two stages | node:20-bookworm-slim, python:3.12-slim-bookworm | `Dockerfile` |
| Static file server | Flask + WhiteNoise under gunicorn | Flask 3.x, WhiteNoise 6.x, gunicorn 22 to 25 | `server/app.py`, `server/requirements.txt` |
| Python runtime for the server | CPython | 3.12 (Docker image `python:3.12-slim-bookworm`; `runtime.txt` pins 3.12.8) | `server/` |

Installed but never imported: `@radix-ui/react-select`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip` and `class-variance-authority`. They come from the starter template. You can remove them with `npm uninstall`; the bundle does not include them today because nothing imports them.

There is no test framework (no Vitest, Jest or Playwright) and no `test` script. Checks are `tsc -b` (type check, part of every build) and `npm run lint`.

## 3. Modelling layer: MATLAB

### 3.1 Requirements

- MATLAB R2021a or newer. `jsonencode(..., 'PrettyPrint', true)` needs R2021a, and `exportgraphics` needs R2020a. Local functions at the end of a script need R2016b.
- Statistics and Machine Learning Toolbox, for `unidrnd` (planting day), `betarnd` (unmanaged water impact probability), `makedist` and `random` (irrigation-water CFU) and `prctile` (every percentile band).
- No Parallel Computing Toolbox. There is no `parfor` and no GPU code.

### 3.2 How a run works

The scripts are plain top-to-bottom scripts, not functions. They start with `clc; clear; rng(1);`, so every run with the same switches produces the same numbers. Right after that, they set `model_dir` (the folder the script is in) and `repo_root`, and every output path is built from those, so the current MATLAB folder does not matter. The one exception is "Run Section": MATLAB cannot report the file's location there, so the script falls back to the current folder and expects it to be the repo root or `model/`.

Outputs of a run: `model/export/<name>.json`, `model/figures/png` and `model/figures/fig`, and the carryover fit `model/june_end_cfu_distribution.mat` (or `scenario_june_end_cfu_distribution.mat`). The next run loads that `.mat` if it exists, so the first run on a fresh clone uses the literature seed and later runs use the self-consistent fit. Delete the `.mat` to go back to the seed. All of these are ignored by git; only the copy in `dashboard/public/data/` is committed. `iterations = 1000`. The field is 1 acre with 58,080 plants, one plant per subplot. The year runs July 1 (day 1) to June 30 (day 365).

Each iteration draws a planting day in November or December and the length of each growth stage. It then steps through the year adding wildlife feces and irrigation water CFU to soil, decaying them, and transferring a fraction from soil to the onion surface from bulbing to harvest. At the end, arrays of iterations × days or iterations × plants are reduced to bands: min, 5th, 25th, 50th, 75th, 95th percentile and max.

Helper functions live at the bottom of `model/Updated_Baseline.m` (line numbers shift as the file changes):

| Function | Purpose |
| --- | --- |
| `onion_irrig_days` | Irrigation event days for one crop, by stage, ending `irr_stop_before_undercut` days before undercutting |
| `depth_for_stage` | Inches per event for a growth stage (PERT draw during bulbing) |
| `sample_IrrigationSource1`, `sample_IrrigationSource2` | Draw irrigation-water CFU per 100 mL (`makedist` and `random`; source 1 is Lognormal(2.1, 0.4)) |
| `calculate_rainfall_cfu_gain` | Extra CFU in the source after rain, from the regression 0.0824R - 0.0011R², floored at 0 |
| `calculate_pond_concentration` | Pond CFU per 100 mL after wildlife runoff is added to the source water |
| `is_wildlife_intrusion_day` | Whether wildlife visits on a given day |
| `distribute_wildlife_to_subplots` | Splits one feces event over 1 or 9 plant locations, conserving CFU |
| `soil_transfer_start_day` | First day of soil-to-onion transfer (bulbing or undercutting) |
| `transferfn` | Piecewise-linear transfer curve. Its own comment says the main model does not use it. |
| `rescale_source_pools` | Keeps the irrigation, wildlife and carryover shares consistent after decay |
| `get_month_index_jul_start` | Day of year to month index, July = 1 |

`model/Scenario_Updated.m` has its own copies of these helpers (it does not call into `Updated_Baseline.m`), minus `rescale_source_pools`, plus `soil_to_onion_harvest`, `summarize_harvest_onion` and `count_harvest_thresholds` for the sweep loops. A fix to a shared helper has to be made in both files.

### 3.3 How scenarios are produced

One scenario is one run with one switch changed in Section 1 of `Updated_Baseline.m`. The switches are listed in the comment block at the top of that file and in [USER_GUIDE.md](USER_GUIDE.md). Sweeps (intensity 20% to 200%, prevalence 0% to 100%) come from `Scenario_Updated.m`, which loops over levels inside one run.

The two soil-amendment files (`S_soil amendment_HTPP.json`, `S_soil amendment_PL.json`) were not produced by any switch in these scripts. Whoever made them did it outside this repository. Ask the modelling lead how they were made before you regenerate them.

## 4. Data layer: JSON files

### 4.1 How data is sent

Data is never sent over a network between components. The hand-off is a file on disk:

1. MATLAB builds a struct (`baseline_data`) and writes it with `jsonencode` and `fprintf` to `model/export/<name>.json`.
2. `Updated_Baseline.m` copies that file to `dashboard/public/data/<name>.json`. `Scenario_Updated.m` does not copy; a person copies its six files.
3. A person renames the file if the dashboard expects a different name (table in [DATA_FILES.md](DATA_FILES.md)).
4. The file is committed and pushed. The build copies `public/` into the site as-is.
5. The browser requests each file with a plain `GET` once, at startup, and keeps the parsed JSON in a Zustand store.

### 4.2 The contract

`dashboard/src/types/index.ts` is the schema. Its field names must match the MATLAB struct fields exactly. Nothing checks this at runtime: if MATLAB renames `daily.p50`, the chart goes blank and no error appears. When you change a field on either side, change the other side in the same commit and open the page to check.

Array conventions that both sides rely on:

- Daily arrays have 365 values, index 0 = July 1.
- Monthly arrays have 12 values, index 0 = July. Harvest months January to May are indices 6 to 10.
- `thresholdByMonth` is 12 months × 4 thresholds (above 1, 5, 10, 20 CFU).
- Intensity sweeps have 10 levels with the 100% level at index 4. Prevalence sweeps have 6 levels (0 to 100) with 100% at the last index.

### 4.3 File naming

File names are the only link between a button and a result. `src/lib/scenarioFiles.ts` holds the list of 19 files fetched at startup and the button-to-file mapping. `src/lib/baselineScenarios.ts` reuses the same names for Scenario Comparison. Names with spaces work because the URL builders encode them.

The 75% and 25% irrigation buttons load each other's files. This was a deliberate change (commit `34553f1`, 2026-09-28, "Swap the 75% and 25% irrigation amount scenario results"). The `volumeFactor` stored inside each file still says the opposite of the button label. Confirm with the modelling lead which is right, then fix either the mapping or the labels so the two agree.

## 5. Frontend layer: the dashboard

### 5.1 How the app is put together

- No router. The open page is `activeTab` in the scenario store, so a refresh always returns to Overview and pages have no URLs.
- Two Zustand stores. `dataStore` holds every fetched JSON. `scenarioStore` holds UI choices (open tab, farm settings). Components subscribe to the slices they need.
- One load at startup. `App.tsx` calls `loadData()`, which fires all requests in parallel. Only `baseline_fin.json` is required; any other missing file leaves its slot `null`, and the page that needs it shows an empty state.
- Charts are Recharts components (`LineChart`, `BarChart`, `ComposedChart`, `Area`, `Line`, `Bar`, axes, `Tooltip`, `Legend`, `ResponsiveContainer`). The source-split chart is plain `<div>`s, not Recharts.
- Soil CFU is plotted as log10(CFU + 1) (`log10p1` in `utils.ts`).
- The `@` import alias means `src/`.

### 5.2 Styling

Tailwind v4 is configured in CSS, not in a `tailwind.config.js`. `src/index.css` has an `@theme` block with the UGA colors (`uga-red` #ba0c2f and the rest), which become classes such as `bg-uga-red`. The root font size is 20px, so every Tailwind size is 25% larger than the Tailwind docs show.

Tailwind generates CSS for every class-like word it finds in source files, comments included. Writing `flex-grow` or `inline` in a comment adds that rule to the CSS bundle. Keep Tailwind class names out of comments.

### 5.3 TypeScript settings that bite

`tsconfig.app.json` has `noUnusedLocals` and `noUnusedParameters`. An unused import or variable fails `tsc -b`, and therefore fails `npm run build` and both deploys. `verbatimModuleSyntax` means type-only imports must use `import type`.

### 5.4 Environment variables

| Variable | Effect |
| --- | --- |
| `VITE_BASE_PATH` | URL prefix for every asset. `/` locally and on Render, `/baseline-updates/` on GitHub Pages. A wrong value makes every JSON request 404. |
| `VITE_DATA_MODE` | Read by `isStaticDataMode()`, which nothing calls. Set it to `static` and leave it. |

## 6. Build and hosting

### 6.1 Node versions

Vite 8, @vitejs/plugin-react 6 and Oxlint 1.73 require Node `^20.19.0 || >=22.12.0`. Use Node 22 or 24 locally.

| Place | Node used |
| --- | --- |
| GitHub Actions | `lts/*` (the current LTS at build time) |
| Dockerfile | `node:20-bookworm-slim` (latest 20.x). Node 20 reached end of life in April 2026; move to `node:22-bookworm-slim` or newer. |
| `server/build.sh` | Installs Node 20 only when the current version is below 18. A machine with Node 18.x skips the install and then fails in Vite. Change the check to 20.19. |

### 6.2 GitHub Pages

Every push to `main` runs `.github/workflows/deploy-pages.yml`: `npm ci`, `npm run build:static` with `VITE_BASE_PATH=/baseline-updates/`, then upload and deploy `dashboard/dist`. A newer push cancels a running deploy. You can also start it by hand from the Actions tab. Live at https://monishbajaj.github.io/baseline-updates/.

### 6.3 Render

`render.yaml` defines one free Docker web service. The Dockerfile builds the site in a Node stage, then copies `dashboard/dist` and `server/app.py` into a Python 3.12 image and runs `gunicorn --chdir server app:app` with 2 workers on `$PORT` (10000). `server/app.py` serves real files through WhiteNoise and returns `index.html` for any other path. Render's free plan stops the service after a period with no traffic, so the first visit after a quiet spell is slow.

`Procfile`, `runtime.txt` (both at the repo root, where hosts look for them) and `server/build.sh` are the non-Docker path. They are not used while `render.yaml` says `runtime: docker`.

### 6.4 Which host to use

Both serve the same build. GitHub Pages needs no server and deploys on every push. Render serves at the site root, and it is the place to start if a real backend is ever added. Neither host computes anything.

## 7. How we work

### 7.1 Roles

The modelling side owns the MATLAB scripts and decides what each scenario means. The dashboard side owns `dashboard/`, the file mapping, and deployment. The JSON contract in `types/index.ts` is shared; changes to it need both sides.

### 7.2 Setting up a machine

| Layer | What to install | First commands |
| --- | --- | --- |
| Model | MATLAB R2021a+ with Statistics and Machine Learning Toolbox | Open `model/Updated_Baseline.m`, press Run |
| Frontend | Node.js 22 or 24, npm | `cd dashboard && cp .env.example .env && npm ci && npm run dev`, then open http://localhost:5173/ |
| Hosting (only to mimic Render) | Python 3.12 | Build with `VITE_BASE_PATH=/ npm run build:static` in `dashboard/`, then from the repo root `python -m venv .venv && .venv/bin/pip install -r server/requirements.txt && .venv/bin/gunicorn --chdir server app:app --bind 127.0.0.1:10000` |
| Docker (optional) | Docker | `docker build -t baseline-updates . && docker run -p 10000:10000 baseline-updates` |

Nobody needs all four. A modeller needs MATLAB only; a dashboard developer needs Node only.

### 7.3 Git

- One branch, `main`. All 11 commits in the history went straight to `main`, with no pull requests, and every push deploys to Pages.
- Commit messages are a one-sentence imperative subject with a closing period, for example "Fix Render deploy by building the Vite dashboard in Docker." Larger commits add a short body.
- Result JSON is committed with the code. Leftover dumps in `model/old_exports/` are committed too, but nothing reads them.
- `Vidalia-Onion-Project-Guide.zip` at the root is a hand-off copy of the repo (`git archive --format=zip --prefix=Vidalia-Onion-Project-Guide/ -o Vidalia-Onion-Project-Guide.zip HEAD`). It is not committed; rebuild it after changes you want to share that way.

### 7.4 Updating results (the most common job)

1. Run `model/Updated_Baseline.m` with one switch changed.
2. Rename the output if needed so it matches the name in [DATA_FILES.md](DATA_FILES.md).
3. Start `npm run dev` in `dashboard/` and open the page and button that use the file. Compare the numbers with the MATLAB console summary.
4. Commit the JSON with a message that says which scenario changed, and push. Pages redeploys in a few minutes.

### 7.5 Adding a new scenario button

1. Produce the JSON and put it in `dashboard/public/data/`.
2. Add the file name to `SCENARIO_JSON_FILES` in `src/lib/scenarioFiles.ts`, and add a branch in `resolveScenarioFilename` for the new value.
3. If it is a new value for an existing setting, widen the type in `src/types/index.ts` (for example `IrrigationVolumeFactor`). If it is a new setting, add it to `FarmCharacteristicsConfig`, to `DEFAULT_FARM_CHARACTERISTICS` in `src/store/scenarioStore.ts`, and to the category and parameter maps in `src/components/FarmCharacteristics.tsx`.
4. Add the button in `FarmCharacteristics.tsx`.
5. If it should appear on Scenario Comparison, add an entry to `src/lib/baselineScenarios.ts`.
6. Run `npm run build` and `npm run lint`, check the page, then update the tables in `docs/DATA_FILES.md` and `docs/USER_GUIDE.md`.

### 7.6 Adding or replacing a sweep

Run `model/Scenario_Updated.m`, copy its six files from `model/export/` into `dashboard/public/data/` without the `_pond_well_50pct` suffix, and refresh. A new kind of sweep also needs an entry in `src/lib/sensitivitySweeps.ts`, a loader slot in `src/store/dataStore.ts`, and file names in `src/lib/sensitivityFiles.ts`.

### 7.7 Checks before you push

```bash
cd dashboard
npm run build   # tsc -b and vite build; fails on type errors and unused imports
npm run lint    # oxlint
npm run dev     # open the pages your change touches
```

## 8. Open issues for the next owner

| Issue | Where | Suggested action |
| --- | --- | --- |
| 75% and 25% irrigation buttons load each other's files; the file contents contradict the labels | `src/lib/scenarioFiles.ts` | Confirm the intended meaning with the modelling lead, then make labels and files agree |
| `server/build.sh` accepts Node 18; Vite 8 needs 20.19+ | `server/build.sh` | Raise the version check (the README is already fixed) |
| The folder split (2026-11-24) has not been run in MATLAB or built by Render yet | `model/*.m` path block, `Dockerfile` | Run `Updated_Baseline.m` once and confirm the JSON lands in both `model/export/` and `dashboard/public/data/`; watch the first Render deploy after the push |
| Two copies of the model helpers | `model/Updated_Baseline.m`, `model/Scenario_Updated.m` | Move shared helpers into function files in `model/` so a fix lands once |
| Docker image uses Node 20, which is end of life | `Dockerfile` | Move to Node 22 or newer |
| No automated tests | `dashboard/` | At minimum, a test that every name in `SCENARIO_JSON_FILES` exists in `public/data/` |
| No runtime check of JSON shape | `src/store/dataStore.ts` | Validate required fields at load and show which file is wrong |
| Soil-amendment results have no MATLAB switch | `model/Updated_Baseline.m` | Add the switch or document how those files were made |
| Several dashboard file names are not produced by MATLAB's naming block | `model/Updated_Baseline.m` export section | Extend the naming block so outputs land under the dashboard names |
| `scenarios.json` is fetched and never read | `src/store/dataStore.ts` | Use it or stop fetching it |
| References page is empty | `src/pages/ReferencesPage.tsx` | Add the citation list |
| Unused dependencies and components | `package.json`, `PercentileBandChart`, `Badge`, `ScenarioChartShell`, `AwaitingDataPage` | Remove or wire up |
| Every push to `main` deploys with no review step | GitHub settings | Consider branch protection and pull requests once more than one person commits |

## 9. Access checklist for a new owner

- Write access to the GitHub repository and Pages settings.
- Access to the Render account that owns the `baseline-updates` service, if Render stays in use.
- A MATLAB license, R2021a or newer, with the Statistics and Machine Learning Toolbox.
- Node.js 22 or 24 and npm.
- Contact with the modelling lead for anything about parameter values, the soil-amendment files, and the irrigation-amount labels.

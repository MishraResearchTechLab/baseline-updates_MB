# User guide

The dashboard is a viewer for Monte Carlo output. A 1-acre southeastern onion field is simulated for a July-to-June year: 58,080 plants, 1,000 iterations, random seed 1. Generic *E. coli* from irrigation water and from wildlife feces enters the soil. From bulbing through harvest, a fraction of that soil contamination transfers to the onion surface. The charts are summaries of those iterations, not a live rerun.

Generic *E. coli* is an indicator of fecal contamination. The introduction page says it is not a measure of a specific pathogen, and the results are estimates for research and decision support. They do not replace a field assessment or a regulatory requirement.

## What you see

The header stays fixed. The sidebar switches pages. There is no URL per page. `activeTab` in `dashboard/src/store/scenarioStore.ts` is React state, so a refresh returns to Overview.

The sidebar footer prints the region, the 1-acre field, 58,080 plants, and the iteration count read from `baseline_fin.json`. A yellow dot on Sensitivity Analysis or Sensitivity Analysis Comparison means at least one of the five sweep files failed to load. Those buttons still open. The page then says which files are missing.

| Sidebar label | State id | What the page does |
| --- | --- | --- |
| Overview | `introduction` | Scope, two figures, and the limitation statement. No simulation numbers. |
| Baseline & Scenarios | `baseline` | One farm setting at a time. Two harvest KPIs, a source split, a year-long soil line, and harvest-month bars. |
| Sensitivity Analysis | `sensitivity` | One sweep, one level on a slider, compared with the 100% level of that sweep. |
| Sensitivity Analysis Comparison | `comparison` | Up to four sweep-and-level pairs on one soil chart, with a harvest chart per pair. |
| Scenario Comparison | `scenarioComparison` | Up to four single-parameter farm scenarios on one soil chart, with a harvest chart per scenario. |
| Model & Data Sources | `references` | Title and one line. The citation list is not filled in. |

### Overview

Text and two images from `dashboard/public/img/`:

- `Model Field Structure.png`
- `Onion Production Calendar.png`

`vidalia-onion-fields.jpeg` and `gemini-onion-fields.jpeg` are in the same folder and are not referenced by the page. `dashboard/Img/` is a second copy of images. Git ignores it. The app serves `dashboard/public/img/` only.

### Baseline and scenarios

The scenario explorer changes one farm condition and resets every other condition to the defaults below. Picking a category tab also re-applies the current value of that category's first control, which resets the other controls. That is `setFarmCharacteristic` in `scenarioStore.ts`: it copies `DEFAULT_FARM_CHARACTERISTICS` and then writes the one key you changed.

Defaults, which load `baseline_fin.json`:

| Control | Default |
| --- | --- |
| Soil amendment | None |
| Wildlife | Deer and feral swine together |
| Fecal deposit locations | 1 plant location per event |
| Intrusion frequency | Every day |
| Water quality | Meets the model reference (GM at or below 126 and STV at or below 410 CFU/100 mL) |
| Rainfall runoff | Runoff can enter the irrigation source |
| Irrigation amount | 100% of the stage depths |
| Irrigation stop | 7 days before root undercutting |
| Field curing | 7 days from undercutting to harvest |

The water-quality note on the control cites the 2015 FDA Produce Safety Rule criteria. The MATLAB switch names are `fda`, `non_fda`, and `unmanaged`. The screen says "meets model reference threshold", "exceeds model reference threshold", and "not sure / not tested". The scenario store uses its own names for the same choices: `regulatoryStandard` is `fda_approved`, `non_fda_approved`, or `unmanaged`, and `wildlifeType` is `both`, `deer`, or `pig`. The feral swine button stores `pig` and loads `baseline_boar.json`, which MATLAB names after its `boar` setting.

When the selection has a loaded file, the page shows:

- Median onion-surface CFU per onion at harvest, from `summary.medianOnionCFU` when that field exists.
- Percent of onions at or above 10 CFU, from `summary.overallPrevalencePct` when `summary.lod` is 10. Otherwise `summaryMetrics.ts` reconstructs it from `histograms.combinedLog10`.
- A three-way split of harvest onion-surface CFU: irrigation-tagged soil, wildlife-tagged soil, and carryover. Carryover is drawn only when its share is at least 0.5%.
- Median soil CFU for each of 365 days, plotted as log10(CFU + 1). Day 1 is July 1.
- Percent of onions above 1, 5, 10, and 20 CFU in January through May. Those months are indices 6 through 10 in the July-start arrays.

The takeaway block always labels irrigation as the main source and wildlife as the secondary source. The percentages are read from the file. The words "main" and "secondary" are not chosen by comparing those percentages.

The peak month is the harvest month with the largest mean count of onions above 1 CFU (`thresholdByMonth.mean`, threshold index 0).

If the selection has no file, the page says results are not available. If more than one setting differs from the defaults, it says to change one setting at a time. The store is written so that a single click cannot create that second case. It can still happen if something else writes `farmCharacteristics` directly.

### Sensitivity

Five sweeps, defined in `sensitivitySweeps.ts`:

| Button | What varies | Levels |
| --- | --- | --- |
| Wildlife intensity | Wildlife fecal load, irrigation held at 100% | 20% to 200% in steps of 20% |
| Irrigation intensity | Irrigation CFU, wildlife held at 100% | 20% to 200% |
| Wildlife prevalence | Chance a wildlife event is contaminated | 0% to 100% in steps of 20% |
| Irrigation prevalence | Chance an irrigation event is contaminated | 0% to 100% |
| Combined prevalence | Both sources share one contamination probability | 0% to 100% |

The page opens on wildlife intensity. A sweep whose file did not load has a disabled button. If the wildlife intensity file is missing (both copies), the page opens with no charts until you pick a sweep that loaded. The slider starts on the label `100%` when that label exists. Intensity files have it at index 4. Prevalence files use 0, 20, 40, 60, 80, 100, so their reference index is the last level, not the middle.

The year-round chart draws the selected level in the sweep color and, when you leave the reference, a dashed gray line for the reference. Harvest bars for the selected level sit beside the reference bars. "Median soil CFU on harvest day" is `harvestDay.median` for that level. That is a soil value on the harvest day, not the onion-surface KPI used on the Baseline page.

### Comparisons

Sensitivity comparison starts with one card per loaded sweep among wildlife intensity, irrigation intensity, wildlife prevalence, and irrigation prevalence, each at its reference level. Combined prevalence is not in the starting set. You can switch a card to it from that card's dropdown, or press "Add comparison" while fewer than four cards are open. That button adds the first loaded sweep not already on a card, at its reference level, or a second copy of the first loaded sweep if every sweep is in use. The page holds four cards at most and at least one. Line colors come from each sweep's color ramp and the chosen level.

Scenario comparison starts with baseline, poultry litter, white-tailed deer, and no rainfall runoff, skipping any of those whose JSON did not load. Each card's harvest number is the onion-surface median, the same KPI as Baseline. Colors follow card position (red, blue, green, orange), so removing a card recolors the cards after it.

## Field the model uses

These are the switches at the top of `model/Updated_Baseline.m`. The dashboard cannot change them. It can only display a JSON that was produced with one of them changed.

- Planting day is drawn in November-December (day 124 through 184 of the July-start year). Establishment is 14 to 28 days, vegetative growth 28 to 35 days, bulb development 42 to 56 days, maturation 7 to 14 days. Harvest can fall in the next July-start year.
- Irrigation depth is 0.50 in every 7 days in establishment and vegetative growth. During bulbing the depth is a PERT sample from 0.50, 0.60, 1.00 inches every 3 days. `irrigation_volume_factor` multiplies all of those depths. 1.00 is the full amount. 0.75, 0.50, and 0.25 are 75%, 50%, and 25% of that amount.
- Irrigation stops `irr_stop_before_undercut` days before undercutting (0, 7, or 10). Curing is the days from undercutting to harvest (0, 3, 7, or 14). The script default for curing is 7. A comment in the script says the manuscript baseline is 14. The file the dashboard calls baseline has curing 7.
- Soil-to-onion transfer starts at bulbing and runs daily (`soil_transfer_interval = 1`). There is no direct irrigation-to-onion route in this script.
- Water quality draws 20 samples. `fda` keeps only sets with GM at or below 126 and STV at or below 410, from Lognormal(2.1, 0.4). `non_fda` keeps only sets that miss at least one of those limits, from Lognormal(5.1, 0.4). `unmanaged` draws an impact probability from Beta(3, 2) each iteration (mean 0.60) and does not force the set to pass or fail.
- Wildlife visits every `intrusion_interval` days (1, 3, or 7) when the schedule is on. Each visit drops one day's feces. Fewer visits means less feces. The total is not conserved across skipped days.
- Each feces event is split across 1 or 9 plant locations. The CFU of that event is conserved: each location gets the total divided by the location count.
- `wildlife_type` is `both`, `deer`, or `boar`.
- `use_rainfall_cfu_gain` adds rainfall CFU to the irrigation source when true.
- `use_pond_well_blend` mixes the source as half pond and half well. The well term is a placeholder of 0 CFU/100 mL until well samples are wired in. Every scenario JSON currently in `dashboard/public/data/` has this blend turned on, including `baseline_fin.json`.

`Updated_Baseline.m` has no soil-amendment switch. `S_soil amendment_HTPP.json` and `S_soil amendment_PL.json` still load, and their harvest numbers differ from `baseline_fin.json` (median onion-surface CFU about 13.0 and 8.7, against about 1.65 in the baseline file). Their recorded wildlife, curing, volume, water, runoff, and pond fields match the baseline file. The amendment name exists only in the filename.

## How to put a new run on the screen

1. Open `model/Updated_Baseline.m` in MATLAB. It builds its paths from its own location, so the current folder does not matter: it writes `model/export/<name>.json` and copies the same file to `dashboard/public/data/`. (If you use "Run Section" instead of Run, start MATLAB in the repo root or in `model/`.)
2. Set one switch in Section 1. Leave the others at the values that match the button you want to update. The naming block in Section 9 only recognizes some combinations. Read [DATA_FILES.md](DATA_FILES.md) and rename the output to the name in the "Dashboard fetches" column.
3. Run `Updated_Baseline.m`. It calls `jsonencode` and writes pretty-printed JSON. `rng(1)` and `iterations = 1000` are at the top. Change either and the percentiles move.
4. For a sensitivity or prevalence sweep, run `model/Scenario_Updated.m`. It writes six files into `model/export/`. Copy `scenarios.json`, `wildlife_intensity.json`, `irrigation_intensity.json`, `wildlife_prevalence.json`, `irrigation_prevalence.json`, and `both_prevalence.json` into `dashboard/public/data/`. If `use_pond_well_blend` is on, the script inserts `_pond_well_50pct` before `.json`. The dashboard's first choice is the name without that suffix. It falls back to `dashboard/public/data/export_fin_Sensitivity/` only when the unsuffixed file is missing.
5. Restart `npm run dev`, or refresh if the dev server is already running. Vite serves `public/` as static files, so a replaced JSON is picked up on the next page load. `loadData()` runs once, when `App` mounts.

The app does not watch the JSON folder and does not upload anything. Replacing a file on disk is the whole update.

## Run and deploy

Local development is in the root [README](../README.md). Two hosting paths exist.

GitHub Pages builds on every push to `main`, and when someone starts the workflow by hand. The job runs in `dashboard/`, uses `npm ci`, sets `VITE_DATA_MODE=static` and `VITE_BASE_PATH=/baseline-updates/`, and uploads `dashboard/dist`. Asset URLs have to include `/baseline-updates/` or the JSON and images 404 on that host. `withBase()` in `publicUrl.ts` prepends `import.meta.env.BASE_URL`, which Vite fills from `VITE_BASE_PATH`.

Render uses the Dockerfile. The first stage is Node 20: `npm ci`, then `npm run build:static` with `VITE_BASE_PATH=/`. The second stage is Python 3.12: install `server/requirements.txt`, copy `server/app.py` and `dashboard/dist`, and run gunicorn on port 10000 unless `PORT` is set. `server/app.py` serves `index.html` at `/` and for any path that is not a real file, so a refresh of a client route still returns the app. Hashed assets go through WhiteNoise. `server/build.sh` does the same Node-then-pip sequence on a machine that is not using Docker. `render.yaml` selects the Docker service.

`VITE_DATA_MODE=api` changes nothing except `isStaticDataMode()`, and nothing in the load path calls `isStaticDataMode()`. The fetch URLs are always the static JSON files.

## Limits that are easy to miss

- One click, one parameter. A combined "poultry litter and deer" case is not a stored file, and the UI will not ask the server to make one.
- The 25% and 75% irrigation buttons load each other's files. The 50% button matches. Details and the MATLAB side of the names are in [DATA_FILES.md](DATA_FILES.md).
- The 14-day curing button loads `baseline_curing_14_pond_well_50pct.json`. A plain `baseline_curing_14.json` from a run with the pond blend off is never requested.
- `scenarios.json` is fetched and stored, and no page reads it. Scenario comparison uses the single-scenario files (`baseline_fin.json` and the `S_` / `baseline_` siblings), not `scenarios.json`.
- `PercentileBandChart`, `Badge`, `ScenarioChartShell`, and `AwaitingDataPage` are in `src` and are not mounted.
- Some exports are never read: `formatNumber`, `formatCompact`, and `formatPct` in `utils.ts`; `LEVELS_10`, `BASELINE_LEVEL_IDX`, and `THRESHOLDS` in `constants/index.ts`; the duplicate month and threshold constants in `types/index.ts`; the `--color-thresh-*` tokens in `index.css`; and `activeWildlifeParameter`, `source`, and `levelIdx` in the scenario store. `public/favicon.svg` and `public/icons.svg` are not linked from `index.html` or any component.
- Model & Data Sources has no citations yet.

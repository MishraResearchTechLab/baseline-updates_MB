# How data moves

Nothing is posted to a model service. A number on the screen was written by MATLAB into a JSON file, copied into `dashboard/public/data/`, fetched once with `GET` when the page loads, and then read from memory.

## 1. MATLAB builds one scenario

`model/Updated_Baseline.m` is the file that matches the dashboard's single-scenario JSON. It builds its output paths from its own location, so it can be run from any folder.

Section 1 draws the crop calendar and reads the manual switches: volume factor, irrigation stop, curing days, soil-transfer start, water-quality scenario, intrusion interval, feces locations, wildlife type, rainfall CFU gain, and the pond/well blend. `iterations = 1000` and `rng(1)` fix the Monte Carlo size and the seed.

Later sections accumulate wildlife feces and irrigation CFU in the soil, track daily soil CFU, attribute deer versus boar, transfer soil CFU onto the onion from bulbing to harvest, and reduce the arrays to percentile bands. The bands are min, 5th, 25th, 50th, 75th, 95th, and max. Daily bands have 365 values. Month arrays are July through June, twelve values. Harvest charts use January through May, which are positions 7 through 11 if you count from 1, and indices 6 through 10 in JavaScript.

Section 9, despite the heading number, is the JSON export. It fills a struct (`baseline_data`) and writes it with `jsonencode(..., 'PrettyPrint', true)`. The file goes to `model/export/<name>.json`. The same bytes are copied to `dashboard/public/data/<name>.json`. The `<name>` rules are in [DATA_FILES.md](DATA_FILES.md). Several names the dashboard asks for (`baseline_fin.json`, `baseline_feces_9.json`, `baseline_wildlife_3.json`, `Wildlife_freq_7.json`, `S_irrigation_stop at 0 d.json`, `S_irrigation_stop at 10 d.json`, the two soil-amendment files) are not produced by that naming block. Those files in `public/data/` were placed there under the dashboard's names. Check `wildlifeType`, `harvestTiming`, `irrigationSchedule.volumeFactor`, `waterQuality.scenario`, `wildlifeIntrusion`, `rainfallRunoff`, and `pondWellBlend` inside the file if you need to know which switch was on.

`model/legacy/default_baseline.m` is the previous script. Its Section 4 still has a direct irrigation-to-onion pathway. Do not replace `public/data` from that script if you want the current dashboard shape. `Updated_Baseline.m` keeps `irrigationDaily` in the JSON for the old shape and records that the live route is soil transfer only (`pathwayContribution.note`).

## 2. MATLAB builds the sweeps

`model/Scenario_Updated.m` repeats the field model, then:

- Section 12 builds the scenario block written to `scenarios.json` (irrigation only, wildlife only, both, and the deer/boar split).
- Section 13 loops intensity from 20% to 200% and writes `wildlife_intensity.json` and `irrigation_intensity.json`.
- Section 14 loops prevalence from 0% to 100% and writes `wildlife_prevalence.json`, `irrigation_prevalence.json`, and `both_prevalence.json`.
- Section 15 `jsonencode`s those six structs into `model/export/`.

There is no `copyfile` into `dashboard/public/data/` in this script. You copy the six files. With the pond/well blend on, the names gain `_pond_well_50pct` (`scenarios_pond_well_50pct.json`, and the same suffix on the five sweep files).

`dashboard/public/data/` currently has both the unsuffixed sweep files and a second set under `export_fin_Sensitivity/` with the suffix. The six pairs are byte-for-byte identical, and both come from 1000-iteration runs. The loader prefers the unsuffixed file.

## 3. Vite publishes the folder

`dashboard/public/` is copied to the site root at build time, and the dev server exposes it as well. A file at `dashboard/public/data/baseline_fin.json` is requested as `{base}data/baseline_fin.json`.

`dashboard/vite.config.ts` sets `base` from `VITE_BASE_PATH`, or `/` when that variable is unset. GitHub Actions sets `/baseline-updates/`. The Dockerfile and `server/build.sh` set `/`. `withBase()` joins that base with the relative path and strips a leading slash from the relative path so the join does not become `//`.

Filenames with spaces (`S_irrigation_stop at 0 d.json`, `S_soil amendment_HTPP.json`, and the others) go through `encodeURIComponent`. `scenarioDataUrl` encodes only the filename and puts `data/` in front of it. `sensitivityTestDataUrl` encodes `data`, `export_fin_Sensitivity`, and the filename one segment at a time, then joins them with `/`. Encoding the whole path in one call would encode the slashes.

## 4. The browser fetches once

`dashboard/src/main.tsx` mounts `App` inside React `StrictMode`. `App` calls `loadData()` from `dashboard/src/store/dataStore.ts` in an effect. Until that promise settles, the UI is the spinner ("Loading QMRA Data"). If `baseline_fin.json` is missing or not valid JSON, the UI is the error panel and the other pages never mount. Other missing files do not block startup. Their slots stay `null`, and the page that needs them shows its empty state.

`loadData` fires these `GET`s together:

- Every name in `SCENARIO_JSON_FILES` (`dashboard/src/lib/scenarioFiles.ts`). Duplicates are removed. Each success is stored in `scenarioCache` under the filename.
- `data/scenarios.json`, stored as `scenarios`. No page reads it afterward.
- Five sweep loads. Each tries `data/<canonical>.json` first and `data/export_fin_Sensitivity/<file>_pond_well_50pct.json` second. A failed response or a network throw becomes `null` (`tryFetchJson`). It does not reject the whole `loadData`.

`scenarioCache['baseline_fin.json']` is also stored as `baseline`. The sidebar reads `baseline.summary.iterations` from that object.

Changing a farm control does not fetch. `resolveScenarioFilename` maps the config to a name, and `getScenarioData` returns `scenarioCache[name]` or `null`.

## 5. Pages read the store

`useDataStore` and `useScenarioStore` are Zustand stores. Components subscribe to the slices they render.

Baseline page: `getScenarioData(farmCharacteristics)` then `getMedianOnionCFUPerPlant` and `getOverallPrevalencePct`. The soil line is `daily.p50`. The bars are `thresholdByMonth.meanPct`. The donut is `sourceContribution`.

Sensitivity page: local React state for the sweep id and the level index. `buildSweep` picks one of the five loaded objects and returns labels, `daily.p50` rows, `thresholdByMonth`, and `harvestDay.median`. `dailyRow` substitutes 365 zeros when a row is missing. `monthThreshRow` substitutes twelve rows of four zeros when `meanPct` is missing, and the insight text says the harvest bars were not in the JSON.

Comparison pages keep their own slot state (which sweep or scenario, which level). They do not write the scenario store. The scenario store's `source` and `levelIdx` are unused by the current pages.

## 6. Charts transform, they do not refetch

`YearRoundLineChart` maps each daily CFU through `log10p1` (`log10(max(n, 0) + 1)`) and places month ticks at `MONTH_TICKS` in `constants/index.ts` (day 15, 46, 77, and so on). The axis title is log10 CFU/g in soil.

`HarvestBarChart` keeps the five harvest months and four thresholds. Colors are `THRESHOLD_COLORS`: green above 1, blue above 5, orange above 10, red above 20. `ChartLegend` draws that order itself because Recharts does not guarantee legend order.

`SourceDonut` is a horizontal stacked bar made of plain `<div>`s. Each segment's `flex-grow` is its percentage. Irrigation is `#1E88E5`, wildlife is `#43A047`, carryover is `#6D4C41`.

## 7. What is not a data path

- The References page.
- `isStaticDataMode()` and `VITE_DATA_MODE`. The loader never branches on them.
- `model/old_exports/export/` and `model/old_exports/export (2)/`. They are leftover JSON dumps. `.dockerignore` excludes them, and the React app does not fetch them.
- `dashboard/dist/`. That is build output. Flask serves it in production. Editing it does not change the next `npm run dev` session.
- `node_modules/`. Dependencies only.

## Request list on a full load

All of these are `GET`, same origin, no headers beyond the browser default, no body.

Scenario files, from `SCENARIO_JSON_FILES`:

- `baseline_fin.json`
- `baseline_deer.json`
- `baseline_boar.json`
- `baseline_feces_9.json`
- `baseline_curing_0.json`
- `baseline_curing_3.json`
- `baseline_curing_14_pond_well_50pct.json`
- `baseline_wildlife_3.json`
- `Wildlife_freq_7.json`
- `S_irrigation_stop at 0 d.json`
- `S_irrigation_stop at 10 d.json`
- `S_irrigation_FDA_not approved.json`
- `S_irrigation_unmanaged.json`
- `S_irrigation_runoff_no.json`
- `S_irrigation_volume_75pct.json`
- `S_irrigation_volume_50pct.json`
- `S_irrigation_volume_25pct.json`
- `S_soil amendment_HTPP.json`
- `S_soil amendment_PL.json`

Plus `scenarios.json`, then the five canonical sweep names, and the five `export_fin_Sensitivity/` names only for sweeps whose canonical file returned a non-OK response.

Images, only if you open Overview:

- `img/Model Field Structure.png`
- `img/Onion Production Calendar.png`

On GitHub Pages every path above is prefixed with `/baseline-updates/`. On Render and on a default local dev server the prefix is `/`.

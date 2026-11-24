# Data files

All runtime JSON lives in `dashboard/public/data/`. The TypeScript shapes are `dashboard/src/types/index.ts`. Field names match the struct fields `model/Updated_Baseline.m` assigns before `jsonencode`. Older exports may omit optional fields (`sourceContribution`, `medianOnionCFU`, `wildlifeSpecies`, `waterQuality`, and the rest marked optional in `types/index.ts`). The UI checks for those before it draws them.

Day 1 of every daily array is July 1. Month index 0 is July. Harvest charts read indices 6 through 10 (January through May).

## Single-scenario files

Each of these is one `BaselineData` object. `parameter` is `"baseline"`. The loader stores them in `scenarioCache`. The Baseline page and Scenario Comparison read that cache. `summary.iterations` is 1000 and `summary.totalPlants` is 58080 in the copies currently in the folder.

`pondWellBlend.usePondWellBlend` is true in every file below. `Updated_Baseline.m` would have named a both-wildlife, curing-7, full-volume, FDA, rainfall-on, pond-blend run `S_irrigation_pond_well_50pct.json`. The dashboard's reference file is `baseline_fin.json`, which is that blend with the other baseline switches, saved under the name the loader requires. The well half of the blend is the placeholder 0 CFU/100 mL recorded in `pondWellBlend.wellWaterCfu100mL`.

| Dashboard fetches | Button | What the file itself records |
| --- | --- | --- |
| `baseline_fin.json` | All controls at the defaults | `wildlifeType` both, curing 7, irrigation stop 7, volume factor 1, water `fda`, runoff on, intrusion every 1 day, feces locations 1, pond blend on |
| `baseline_deer.json` | White-tailed deer | `wildlifeType` deer. Other recorded switches match the baseline file. |
| `baseline_boar.json` | Feral swine | `wildlifeType` boar. Other recorded switches match the baseline file. |
| `baseline_feces_9.json` | Multiple locations per event | `wildlifeIntrusion.fecesDepositLocations` 9 |
| `baseline_wildlife_3.json` | Intrusion every 3 days | `wildlifeIntrusion.intervalDays` 3 |
| `Wildlife_freq_7.json` | Intrusion every 7 days | `wildlifeIntrusion.intervalDays` 7 |
| `S_irrigation_FDA_not approved.json` | Exceeds model reference threshold | `waterQuality.scenario` `non_fda`, `meetsFda` false |
| `S_irrigation_unmanaged.json` | Not sure / not tested | `waterQuality.scenario` `unmanaged`, `meetsFda` null |
| `S_irrigation_runoff_no.json` | Rainfall runoff No | `rainfallRunoff.useRainfallCfuGain` false |
| `S_irrigation_stop at 0 d.json` | Stop irrigation the same day as undercutting | `harvestTiming.irrStopBeforeUndercutDays` 0 |
| `S_irrigation_stop at 10 d.json` | Stop irrigation 10 days before undercutting | `harvestTiming.irrStopBeforeUndercutDays` 10 |
| `baseline_curing_0.json` | Curing 0 days | `harvestTiming.curingDays` 0 |
| `baseline_curing_3.json` | Curing 3 days | `harvestTiming.curingDays` 3 |
| `baseline_curing_14_pond_well_50pct.json` | Curing 14 days | `harvestTiming.curingDays` 14, pond blend on |
| `S_soil amendment_HTPP.json` | Heat-treated poultry pellet | Same recorded switches as `baseline_fin.json`. Median onion-surface CFU is about 13.0, prevalence about 89%. The amendment is not a JSON field. |
| `S_soil amendment_PL.json` | Poultry litter | Same recorded switches as `baseline_fin.json`. Median onion-surface CFU is about 8.7, prevalence about 24%. The amendment is not a JSON field. |

### Irrigation amount: the 25% and 75% files are swapped in the UI

The JSON `irrigationSchedule.volumeFactor` is the fraction of baseline stage depth. MATLAB writes that fraction into the filename: factor 0.25 becomes `S_irrigation_volume_25pct.json`, factor 0.75 becomes `S_irrigation_volume_75pct.json`. The files on disk follow that rule.

`resolveScenarioFilename` in `scenarioFiles.ts` and the labels in `baselineScenarios.ts` do the opposite for the two ends:

| Button label | Value stored in the scenario store | File the UI fetches | `volumeFactor` inside that file |
| --- | --- | --- | --- |
| 100% of recommended irrigation amount | 1 | `baseline_fin.json` | 1 |
| 75% of recommended amount | 0.75 | `S_irrigation_volume_25pct.json` | 0.25 |
| 50% of recommended amount | 0.5 | `S_irrigation_volume_50pct.json` | 0.5 |
| 25% of recommended amount | 0.25 | `S_irrigation_volume_75pct.json` | 0.75 |

The swap was made on purpose in commit `34553f1` (2026-09-28, "Swap the 75% and 25% irrigation amount scenario results"), which changed only these two lines. The 50% row matches. The 75% button shows the 25% run, and the 25% button shows the 75% run. Scenario Comparison uses the same filenames, so its "75% of recommended amount" card is the `volumeFactor` 0.25 file.

### Names MATLAB writes by itself

From the bottom of Section 9 in `Updated_Baseline.m`, first match wins. After that, a run with rainfall gain off and a name other than `S_irrigation_runoff_no.json` gets `_no_runoff` appended, and a pond-blend run whose name is not already `S_irrigation_pond_well_50pct.json` gets `_pond_well_50pct` appended.

| Condition | Automatic file name |
| --- | --- |
| Pond blend, rainfall on, curing 7, wildlife both, volume 1, water `fda` | `S_irrigation_pond_well_50pct.json` |
| Water `unmanaged`, and the other baseline switches, pond blend off | `S_irrigation_unmanaged.json` |
| Water `non_fda`, same | `S_irrigation_FDA_not approved.json` |
| Rainfall gain off, curing 7, wildlife both, volume 1, pond blend off | `S_irrigation_runoff_no.json` |
| Volume factor 0.75, other baseline switches, pond blend off | `S_irrigation_volume_75pct.json` |
| Volume factor 0.50, same | `S_irrigation_volume_50pct.json` |
| Volume factor 0.25, same | `S_irrigation_volume_25pct.json` |
| Curing not 7, wildlife both, volume 1 | `baseline_curing_<days>.json` |
| Wildlife `deer` (no earlier branch matched) | `baseline_deer.json` |
| Wildlife `boar` | `baseline_boar.json` |
| Anything else, including the plain both-wildlife baseline | `baseline.json` |

`baseline.json` is not the name the dashboard loads. Copy or rename it to `baseline_fin.json`.

Irrigation-stop, feces-location, and intrusion-interval runs fall through to `baseline.json` (or `baseline_deer.json` / `baseline_boar.json`) because those switches are not in the naming block. Rename the copy to the dashboard name in the first table. A curing-14 run with the pond blend on is renamed by the suffix rule to `baseline_curing_14_pond_well_50pct.json`, which is the name the 14-day button fetches.

The soil-amendment names are not in this block. `Updated_Baseline.m` does not set an amendment variable.

## Sweep files

`SensitivityPage` and `ComparisonPage` read these. `loadSensitivityJson` tries the first column, then the second.

| First choice, in `public/data/` | Fallback, in `public/data/export_fin_Sensitivity/` | Shape |
| --- | --- | --- |
| `wildlife_intensity.json` | `wildlife_intensity_pond_well_50pct.json` | `IntensityData`, 10 levels |
| `irrigation_intensity.json` | `irrigation_intensity_pond_well_50pct.json` | `IntensityData`, 10 levels |
| `wildlife_prevalence.json` | `wildlife_prevalence_pond_well_50pct.json` | `PrevalenceData`, 6 levels |
| `irrigation_prevalence.json` | `irrigation_prevalence_pond_well_50pct.json` | `PrevalenceData`, 6 levels |
| `both_prevalence.json` | `both_prevalence_pond_well_50pct.json` | `PrevalenceData`, 6 levels |

Both copies exist in the tree right now, so the fallback files are not the ones on screen.

Intensity `daily` and `monthly` bands are 10 rows by 365 days, or 10 by 12 months. `harvestDay.median` is one soil CFU per level. `harvestDay.pctChangeFromBaseline` is versus level index 4 (the 100% row). `thresholdByMonth.meanPct` is levels by 12 months by 4 thresholds.

Prevalence files store `daily.p50` and `monthly.p50` only, plus `harvestDay.median`. `harvestOnion` and `thresholdByMonth` are optional. The sensitivity page still plots harvest bars when `thresholdByMonth` is present.

`scenarios.json` (and `export_fin_Sensitivity/scenarios_pond_well_50pct.json`) is the Section 12 export: `irrigationOnly`, `wildlifeOnly`, `baseline`, and optional deer/boar daily bands. `dataStore.ts` fetches `data/scenarios.json` and saves it. No component reads `state.scenarios`.

## Other JSON on disk

`model/old_exports/export/baseline.json` and the files under `model/old_exports/export (2)/` are earlier dumps. The app does not fetch them. Docker builds ignore the whole `model/` folder (`.dockerignore`).

## Fields the charts actually use

| JSON path | Who reads it |
| --- | --- |
| `summary.medianOnionCFU`, or `histograms.combinedLog10` if that field is absent | Baseline KPI and scenario-comparison cards, via `getMedianOnionCFUPerPlant` |
| `summary.overallPrevalencePct` when `summary.lod` is 10, else the combined histogram | Baseline prevalence KPI, via `getOverallPrevalencePct`. The cutoff is `PREVALENCE_LOD` in `constants/index.ts`, which is 10 CFU. |
| `summary.iterations`, `summary.totalPlants` | Sidebar, baseline subtitle, and the histogram reconstructions |
| `sourceContribution.irrigationPct`, `.wildlifePct`, `.carryoverPct` | Source split and the takeaway text |
| `daily.p50` | Year-round soil line on Baseline and Scenario Comparison. Length 365. |
| `thresholdByMonth.mean` | Peak harvest month (count of plants above 1 CFU) |
| `thresholdByMonth.meanPct` | Harvest bars, as a percent of `plantnum` |
| `daily.p50[level]`, `thresholdByMonth.meanPct[level]`, `harvestDay.median[level]`, `labels` | Sensitivity and sensitivity comparison |

`monthly`, `irrigationDaily`, `soilPathwayDaily`, `curingDecay`, `curingPeriod`, `onionSurface`, `wildlifeSpecies`, and the histogram bins other than the combined-log10 fallback are in the file and in `types/index.ts`. The current pages do not plot them.

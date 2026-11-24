# model/ — the MATLAB model (layer 1)

This is the "backend" of the project, but it does not run on a server. Someone runs these scripts in MATLAB on their own machine, and they write JSON. The website only reads that JSON.

| File | What it does | Output |
| --- | --- | --- |
| `Updated_Baseline.m` | Single-scenario Monte Carlo model. Change one switch in Section 1, then Run. | `model/export/<name>.json`, also copied to `dashboard/public/data/` |
| `Scenario_Updated.m` | Sensitivity and prevalence sweeps. | Six files in `model/export/`. Copy them to `dashboard/public/data/` by hand. |
| `legacy/default_baseline.m` | Older version, kept for reference. Do not use its output for the dashboard. | `export/` under whatever folder MATLAB is in |
| `old_exports/` | Earlier JSON dumps. Nothing reads them. | — |

Both current scripts build their paths from their own location, so you can run them from any folder. Run outputs (`export/`, `figures/`, `*.mat`) are ignored by git. Only the copy in `dashboard/public/data/` is committed and deployed.

More detail: [../docs/USER_GUIDE.md](../docs/USER_GUIDE.md) (how to put a new run on screen) and [../docs/DATA_FILES.md](../docs/DATA_FILES.md) (which file name the dashboard expects).

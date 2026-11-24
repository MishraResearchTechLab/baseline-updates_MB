# Dashboard

React 19 and TypeScript, bundled by Vite 8. The UI reads JSON from `public/data/`. It does not call MATLAB and it does not call an API. The project guide is in [../docs/README.md](../docs/README.md).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server. Default URL http://localhost:5173/ . `public/` is served as the site root. |
| `npm run build` and `npm run build:static` | `tsc -b` then `vite build`. Output is `dist/`. Both scripts are the same command. |
| `npm run preview` | Serves `dist/` locally. |
| `npm run lint` | Oxlint, using `.oxlintrc.json`. |

`npm ci` installs the lockfile (`package-lock.json`). Use that in CI and in the Docker build so the install matches the lockfile.

## Environment

Copy `.env.example` to `.env` if you want the variables in a file. Both have defaults in code when unset.

| Variable | Local default | GitHub Pages | Render / Docker |
| --- | --- | --- | --- |
| `VITE_DATA_MODE` | `static` | `static` | `static` |
| `VITE_BASE_PATH` | `/` | `/baseline-updates/` | `/` |

`VITE_BASE_PATH` becomes Vite's `base` (`vite.config.ts`) and `import.meta.env.BASE_URL`. `src/lib/publicUrl.ts` prefixes every JSON and image URL with it. `VITE_DATA_MODE=api` is unused. `isStaticDataMode()` exists, and `loadData` does not call it.

The `@` import alias points at `src/` (`vite.config.ts` and `tsconfig.app.json`).

## Layout

`index.html` mounts `<div id="root">` and loads `src/main.tsx`. `main.tsx` renders `App` in `StrictMode`. `App` loads JSON once, then shows `Header`, `Sidebar`, and one page.

`src/index.css` defines the UGA color tokens (`bg-uga-red` and the rest) and sets the root font size to 20px, so every Tailwind text size is based on 20px.

`tsconfig.json` references `tsconfig.app.json` (the `src` program) and `tsconfig.node.json` (`vite.config.ts` only). Neither config emits JavaScript. Vite does the emit. `noUnusedLocals` is on, so an import you stop using fails `tsc -b`.

State:

- `src/store/dataStore.ts` holds fetched JSON.
- `src/store/scenarioStore.ts` holds the sidebar tab and the farm-characteristic selection.

Data contracts:

- `src/types/index.ts` is the JSON shape.
- `src/lib/scenarioFiles.ts` maps one changed farm setting to a filename.
- `src/lib/baselineScenarios.ts` is the scenario-comparison menu. It uses the same filenames.
- `src/lib/sensitivityFiles.ts` and `src/lib/sensitivitySweeps.ts` cover the five sweeps.
- `src/lib/summaryMetrics.ts` is the two harvest KPIs.
- `src/constants/index.ts` is field size, month order, threshold colors, and the sweep color ramps.

The pages and components are listed in [../docs/FILE_CATALOG.md](../docs/FILE_CATALOG.md). Comments at the top of each file say the same thing in shorter form.

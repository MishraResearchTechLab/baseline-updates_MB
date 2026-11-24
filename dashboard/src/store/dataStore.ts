/**
 * Zustand store that holds every JSON file the dashboard fetched.
 *
 * loadData() is called once, by App.tsx on mount. It sends all requests in parallel,
 * as plain same-origin GETs with no body:
 *   1. Every file in SCENARIO_JSON_FILES (lib/scenarioFiles.ts). Each one that loads
 *      goes into scenarioCache under its filename.
 *   2. data/scenarios.json, stored as `scenarios`. No page reads it today.
 *   3. The five sweep files (lib/sensitivityFiles.ts). Each is tried at
 *      data/<name>.json first, then data/export_fin_Sensitivity/<name>_pond_well_50pct.json.
 *
 * Only baseline_fin.json is required. If it fails, `error` is set and App.tsx shows the
 * error screen. Any other failure leaves that slot null (or that key out of
 * scenarioCache), and the page that needs it shows an empty state.
 *
 * Nothing is fetched after startup. Changing a farm control calls getScenarioData,
 * which turns the selection into a filename and looks it up in scenarioCache. To show
 * a new MATLAB result, replace the file in public/data/ and reload the browser tab.
 *
 * VITE_DATA_MODE and isStaticDataMode() are not consulted. The URLs always point at
 * static files.
 *
 * Read by: App.tsx (loading, error, baseline, loadData); Sidebar (baseline iterations,
 * and whether all five sweeps loaded); BaselinePage (getScenarioData); SensitivityPage
 * and ComparisonPage (the five sweep slots); ScenarioComparisonPage (scenarioCache).
 * Request list and order of events: docs/HOW_DATA_MOVES.md.
 */
import { create } from 'zustand';
import type { BaselineData, IntensityData, PrevalenceData, ScenariosData } from '@/types';
import type { FarmCharacteristicsConfig } from '@/types';
import { withBase } from '@/lib/publicUrl';
import { SCENARIO_JSON_FILES, resolveScenarioFilename, scenarioDataUrl } from '@/lib/scenarioFiles';
import { SENSITIVITY_CANONICAL_FILES, SENSITIVITY_TEST_FILES, sensitivityTestDataUrl } from '@/lib/sensitivityFiles';

/**
 * GET one JSON file. Returns null on a non-2xx status, a network error, or invalid
 * JSON, so one bad file never rejects loadData. The body is cast to T without any
 * shape check.
 */
async function tryFetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Load one sweep: the canonical name in data/ first, then the _pond_well_50pct copy in
 * data/export_fin_Sensitivity/. The second request is sent only when the first returns
 * null. The two copies in the repo today are byte-identical 1000-iteration exports.
 */
async function loadSensitivityJson<T>(canonical: string, testFile: string): Promise<T | null> {
  return (
    (await tryFetchJson<T>(scenarioDataUrl(canonical))) ??
    (await tryFetchJson<T>(sensitivityTestDataUrl(testFile)))
  );
}

interface DataState {
  /** Same object as scenarioCache['baseline_fin.json']. */
  baseline: BaselineData | null;
  /** Single-scenario files keyed by filename. Files that failed to load are absent. */
  scenarioCache: Record<string, BaselineData>;
  /** scenarios.json. Stored but not read by any page. */
  scenarios: ScenariosData | null;
  // The five sweeps. null when neither the canonical file nor the fallback loaded.
  wildlife: IntensityData | null;
  irrigation: IntensityData | null;
  wildlifePrevalence: PrevalenceData | null;
  irrigationPrevalence: PrevalenceData | null;
  bothPrevalence: PrevalenceData | null;

  loading: boolean;
  error: string | null;
  loadData: () => Promise<void>;
  /** Cached file for a farm selection, or null if no file matches or it did not load. */
  getScenarioData: (config: FarmCharacteristicsConfig) => BaselineData | null;
}

export const useDataStore = create<DataState>((set, get) => ({
  baseline: null,
  scenarioCache: {},
  scenarios: null,
  wildlife: null,
  irrigation: null,
  wildlifePrevalence: null,
  irrigationPrevalence: null,
  bothPrevalence: null,
  loading: true,
  error: null,

  getScenarioData: (config) => {
    const filename = resolveScenarioFilename(config);
    if (!filename) return null;
    return get().scenarioCache[filename] ?? null;
  },

  loadData: async () => {
    set({ loading: true, error: null });
    try {
      // A Set drops repeated names so each file is requested once.
      const uniqueFiles = [...new Set(SCENARIO_JSON_FILES)];

      const [scenarioEntries, scenarios, wildlife, irrigation, wildlifePrevalence, irrigationPrevalence, bothPrevalence] =
        await Promise.all([
          Promise.all(
            uniqueFiles.map(async (file) => {
              const data = await tryFetchJson<BaselineData>(scenarioDataUrl(file));
              return [file, data] as const;
            }),
          ),
          tryFetchJson<ScenariosData>(withBase('data/scenarios.json')),
          loadSensitivityJson<IntensityData>(
            SENSITIVITY_CANONICAL_FILES.wildlifeIntensity,
            SENSITIVITY_TEST_FILES.wildlifeIntensity,
          ),
          loadSensitivityJson<IntensityData>(
            SENSITIVITY_CANONICAL_FILES.irrigationIntensity,
            SENSITIVITY_TEST_FILES.irrigationIntensity,
          ),
          loadSensitivityJson<PrevalenceData>(
            SENSITIVITY_CANONICAL_FILES.wildlifePrevalence,
            SENSITIVITY_TEST_FILES.wildlifePrevalence,
          ),
          loadSensitivityJson<PrevalenceData>(
            SENSITIVITY_CANONICAL_FILES.irrigationPrevalence,
            SENSITIVITY_TEST_FILES.irrigationPrevalence,
          ),
          loadSensitivityJson<PrevalenceData>(
            SENSITIVITY_CANONICAL_FILES.bothPrevalence,
            SENSITIVITY_TEST_FILES.bothPrevalence,
          ),
        ]);

      // Keep only files that loaded. getScenarioData returns null for the rest.
      const scenarioCache: Record<string, BaselineData> = {};
      for (const [file, data] of scenarioEntries) {
        if (data) scenarioCache[file] = data;
      }

      // baseline_fin.json is the one required file. Without it the app shows the error screen.
      const baseline = scenarioCache['baseline_fin.json'] ?? null;
      if (!baseline) {
        set({
          loading: false,
          error: 'baseline_fin.json failed to load. Check that /public/data/baseline_fin.json exists.',
        });
        return;
      }

      set({
        baseline,
        scenarioCache,
        scenarios,
        wildlife,
        irrigation,
        wildlifePrevalence,
        irrigationPrevalence,
        bothPrevalence,
        loading: false,
      });
    } catch (err) {
      // tryFetchJson already catches fetch and parse errors, so this is a backstop.
      set({ error: String(err), loading: false });
    }
  },
}));

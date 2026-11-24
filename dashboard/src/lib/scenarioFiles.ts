/**
 * Maps a scenario explorer selection to the JSON file that holds that run.
 *
 * SCENARIO_JSON_FILES is the list store/dataStore.ts fetches from public/data/ at
 * startup. resolveScenarioFilename compares a selection with
 * DEFAULT_FARM_CHARACTERISTICS (store/scenarioStore.ts):
 *   no setting differs     -> 'baseline_fin.json'
 *   exactly one differs    -> that setting's file, or null if the value has no file
 *   more than one differs  -> null (no file exists for combined changes)
 *
 * Irrigation volume mismatch: 0.75 loads S_irrigation_volume_25pct.json and 0.25
 * loads S_irrigation_volume_75pct.json. Inside those files
 * irrigationSchedule.volumeFactor is 0.25 and 0.75. lib/baselineScenarios.ts uses the
 * same pairing. Read docs/DATA_FILES.md before changing either side.
 *
 * Several names here are not what Updated_Baseline.m writes on its own (for example
 * baseline_fin.json, the irrigation-stop, feces, frequency, and soil-amendment files).
 * Rename a fresh MATLAB output to the name listed here; docs/DATA_FILES.md has the
 * mapping.
 *
 * To add a scenario: copy the JSON into public/data/, add the name to
 * SCENARIO_JSON_FILES, add a branch in resolveScenarioFilename, add the value to the
 * matching union in types/index.ts and the option in components/FarmCharacteristics.tsx,
 * and add an entry in lib/baselineScenarios.ts if it belongs on Scenario Comparison.
 *
 * Used by: store/dataStore.ts (all three exports) and pages/BaselinePage.tsx
 * (resolveScenarioFilename).
 */
import type { FarmCharacteristicsConfig } from '@/types';
import { withBase } from '@/lib/publicUrl';
import { DEFAULT_FARM_CHARACTERISTICS } from '@/store/scenarioStore';

/** Single-setting scenario runs in dashboard/public/data/, fetched once at startup. Names may contain spaces. */
export const SCENARIO_JSON_FILES = [
  'baseline_fin.json',
  'baseline_deer.json',
  'baseline_boar.json',
  'baseline_feces_9.json',
  'baseline_curing_0.json',
  'baseline_curing_3.json',
  'baseline_curing_14_pond_well_50pct.json',
  'baseline_wildlife_3.json',
  'Wildlife_freq_7.json',
  'S_irrigation_stop at 0 d.json',
  'S_irrigation_stop at 10 d.json',
  'S_irrigation_FDA_not approved.json',
  'S_irrigation_unmanaged.json',
  'S_irrigation_runoff_no.json',
  'S_irrigation_volume_75pct.json',
  'S_irrigation_volume_50pct.json',
  'S_irrigation_volume_25pct.json',
  'S_soil amendment_HTPP.json',
  'S_soil amendment_PL.json',
] as const;

type ConfigKey = Exclude<keyof FarmCharacteristicsConfig, 'activeWildlifeParameter'>;

/** Settings whose value differs from the default. activeWildlifeParameter is derived, so it is not compared. */
function differingKeys(config: FarmCharacteristicsConfig): ConfigKey[] {
  const d = DEFAULT_FARM_CHARACTERISTICS;
  const keys: ConfigKey[] = [
    'soilAmendment',
    'wildlifeType',
    'fecesDepositLocations',
    'wildlifeFrequencyDays',
    'irrigationStopDays',
    'irrigationVolumeFactor',
    'regulatoryStandard',
    'curingDays',
    'rainfallRunoff',
  ];
  return keys.filter((key) => config[key] !== d[key]);
}

/** Filename for a selection with at most one setting changed from the defaults, or null. */
export function resolveScenarioFilename(config: FarmCharacteristicsConfig): string | null {
  const diffs = differingKeys(config);
  if (diffs.length === 0) return 'baseline_fin.json';
  if (diffs.length > 1) return null;

  switch (diffs[0]) {
    case 'soilAmendment':
      if (config.soilAmendment === 'heat_treated_poultry_pellet') return 'S_soil amendment_HTPP.json';
      if (config.soilAmendment === 'poultry_litter') return 'S_soil amendment_PL.json';
      return null;
    case 'wildlifeType':
      if (config.wildlifeType === 'deer') return 'baseline_deer.json';
      // 'pig' is the dashboard value; the file uses MATLAB's name, 'boar'.
      if (config.wildlifeType === 'pig') return 'baseline_boar.json';
      return null;
    case 'fecesDepositLocations':
      if (config.fecesDepositLocations === 9) return 'baseline_feces_9.json';
      return null;
    case 'wildlifeFrequencyDays':
      if (config.wildlifeFrequencyDays === 3) return 'baseline_wildlife_3.json';
      if (config.wildlifeFrequencyDays === 7) return 'Wildlife_freq_7.json';
      return null;
    case 'irrigationStopDays':
      if (config.irrigationStopDays === 0) return 'S_irrigation_stop at 0 d.json';
      if (config.irrigationStopDays === 10) return 'S_irrigation_stop at 10 d.json';
      return null;
    case 'irrigationVolumeFactor':
      // 0.75 and 0.25 point at each other's files. See the note at the top of this file.
      if (config.irrigationVolumeFactor === 0.75) return 'S_irrigation_volume_25pct.json';
      if (config.irrigationVolumeFactor === 0.5) return 'S_irrigation_volume_50pct.json';
      if (config.irrigationVolumeFactor === 0.25) return 'S_irrigation_volume_75pct.json';
      return null;
    case 'regulatoryStandard':
      if (config.regulatoryStandard === 'non_fda_approved') return 'S_irrigation_FDA_not approved.json';
      if (config.regulatoryStandard === 'unmanaged') return 'S_irrigation_unmanaged.json';
      return null;
    case 'curingDays':
      if (config.curingDays === 0) return 'baseline_curing_0.json';
      if (config.curingDays === 3) return 'baseline_curing_3.json';
      // The 14-day file kept MATLAB's _pond_well_50pct suffix; there is no plain baseline_curing_14.json.
      if (config.curingDays === 14) return 'baseline_curing_14_pond_well_50pct.json';
      return null;
    case 'rainfallRunoff':
      if (config.rainfallRunoff === 'no_runoff') return 'S_irrigation_runoff_no.json';
      return null;
    default:
      return null;
  }
}

/**
 * URL of a file directly in public/data/, with the deployment base. encodeURIComponent
 * turns the spaces in names like 'S_irrigation_stop at 0 d.json' into %20. Only the
 * filename is encoded, so the slash after 'data' stays a slash. dataStore also uses this
 * for the canonical sweep files.
 */
export function scenarioDataUrl(filename: string): string {
  return withBase(`data/${encodeURIComponent(filename)}`);
}

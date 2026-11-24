/**
 * Zustand store for UI state that is not fetched data.
 *
 * activeTab: the page App.tsx renders. Sidebar.tsx sets it. It lives only in memory,
 * so a refresh returns to 'introduction' (Overview).
 *
 * farmCharacteristics: the scenario explorer selection on the Baseline page.
 * components/FarmCharacteristics.tsx writes it; BaselinePage reads it. Every
 * precomputed scenario JSON changes exactly one setting from the defaults, so
 * setFarmCharacteristic does not merge. It starts from DEFAULT_FARM_CHARACTERISTICS
 * and writes only the key that changed, which resets the other eight settings.
 *
 * source and levelIdx are not read by any page. SensitivityPage and the comparison
 * pages keep their own level state.
 *
 * lib/scenarioFiles.ts imports DEFAULT_FARM_CHARACTERISTICS to work out which setting
 * differs from baseline. Changing a default here changes which file every selection
 * loads.
 */
import { create } from 'zustand';
import type { ActiveWildlifeParameter, FarmCharacteristicsConfig } from '@/types';

/** One id per sidebar entry. App.tsx renders the matching page. */
export type PageId =
  | 'introduction'
  | 'baseline'
  | 'sensitivity'
  | 'comparison'
  | 'scenarioComparison'
  | 'references';
export type Source = 'wildlife' | 'irrigation';

/**
 * The baseline selection. With these values resolveScenarioFilename returns
 * baseline_fin.json. They match the switches recorded inside that file: no soil
 * amendment, deer and feral swine, 1 deposit location, intrusion every day, stop
 * irrigation 7 days before undercutting, full volume, water that meets the FDA
 * reference, curing 7 days, rainfall runoff on.
 */
export const DEFAULT_FARM_CHARACTERISTICS: FarmCharacteristicsConfig = {
  soilAmendment: 'none',
  wildlifeType: 'both',
  fecesDepositLocations: 1,
  wildlifeFrequencyDays: 1,
  irrigationStopDays: 7,
  irrigationVolumeFactor: 1,
  regulatoryStandard: 'fda_approved',
  curingDays: 7,
  rainfallRunoff: 'with_runoff',
  activeWildlifeParameter: null,
};

/** True when every setting equals the default. BaselinePage uses it to label the run as the baseline. */
export function isFarmCharacteristicsDefault(config: FarmCharacteristicsConfig): boolean {
  return (
    config.soilAmendment === DEFAULT_FARM_CHARACTERISTICS.soilAmendment &&
    config.wildlifeType === DEFAULT_FARM_CHARACTERISTICS.wildlifeType &&
    config.fecesDepositLocations === DEFAULT_FARM_CHARACTERISTICS.fecesDepositLocations &&
    config.wildlifeFrequencyDays === DEFAULT_FARM_CHARACTERISTICS.wildlifeFrequencyDays &&
    config.irrigationStopDays === DEFAULT_FARM_CHARACTERISTICS.irrigationStopDays &&
    config.irrigationVolumeFactor === DEFAULT_FARM_CHARACTERISTICS.irrigationVolumeFactor &&
    config.regulatoryStandard === DEFAULT_FARM_CHARACTERISTICS.regulatoryStandard &&
    config.curingDays === DEFAULT_FARM_CHARACTERISTICS.curingDays &&
    config.rainfallRunoff === DEFAULT_FARM_CHARACTERISTICS.rainfallRunoff &&
    config.activeWildlifeParameter === DEFAULT_FARM_CHARACTERISTICS.activeWildlifeParameter
  );
}

/** Settings a user can change. activeWildlifeParameter is derived, so it is excluded. */
export type FarmCharacteristicKey = Exclude<keyof FarmCharacteristicsConfig, 'activeWildlifeParameter'>;

/**
 * Config for one changed setting: the defaults everywhere except `key`. Each scenario
 * JSON varies one parameter from baseline, so the previous selection is discarded.
 * activeWildlifeParameter records which wildlife control was changed, or null when the
 * change is not a wildlife setting.
 */
export function applySingleParameterScenario<K extends FarmCharacteristicKey>(
  key: K,
  value: FarmCharacteristicsConfig[K],
): FarmCharacteristicsConfig {
  const activeWildlifeParameter: ActiveWildlifeParameter =
    key === 'wildlifeType' || key === 'fecesDepositLocations' || key === 'wildlifeFrequencyDays' ? key : null;

  return {
    ...DEFAULT_FARM_CHARACTERISTICS,
    [key]: value,
    activeWildlifeParameter,
  };
}

interface ScenarioState {
  activeTab: PageId;
  setActiveTab: (tab: PageId) => void;

  // Not read by any page. SensitivityPage and ComparisonPage keep the sweep and level in local state.
  source: Source;
  setSource: (source: Source) => void;
  levelIdx: number;
  setLevelIdx: (idx: number) => void;

  // Scenario explorer selection. At most one setting differs from the defaults.
  farmCharacteristics: FarmCharacteristicsConfig;
  setFarmCharacteristic: <K extends FarmCharacteristicKey>(
    key: K,
    value: FarmCharacteristicsConfig[K],
  ) => void;
}

export const useScenarioStore = create<ScenarioState>((set) => ({
  activeTab: 'introduction',
  setActiveTab: (tab) => set({ activeTab: tab }),

  source: 'irrigation',
  setSource: (source) => set({ source }),
  levelIdx: 4,
  setLevelIdx: (levelIdx) => set({ levelIdx }),

  farmCharacteristics: DEFAULT_FARM_CHARACTERISTICS,
  setFarmCharacteristic: (key, value) =>
    set({ farmCharacteristics: applySingleParameterScenario(key, value) }),
}));

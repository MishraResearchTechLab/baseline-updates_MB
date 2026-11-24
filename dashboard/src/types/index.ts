// Shared data shapes for the dashboard.
//
// The JSON interfaces mirror the structs that MATLAB passes to jsonencode:
//   Updated_Baseline.m, "SECTION 9: EXPORT TO JSON" (single-scenario files), and
//   new_scenario/Scenario_Updated.m, "SECTION 15: EXPORT TO JSON" (scenarios.json and
//   the five sweep files).
// Property names must match the MATLAB struct field names exactly. The fetched JSON is
// cast to these types with no runtime check (tryFetchJson in store/dataStore.ts), so a
// renamed field in MATLAB shows up as `undefined` in a chart, not as a compile error.
//
// Properties marked `?` are missing from older exports; code that reads them checks
// first. The JSON can also carry fields that are not declared here (for example
// irrigationSchedule and pondWellBlend). TypeScript ignores them.
//
// The farm-characteristics types at the bottom are dashboard-only. They describe the
// scenario explorer controls; lib/scenarioFiles.ts turns a selection into a filename.
//
// Which chart reads which field: docs/DATA_FILES.md.

/**
 * Seven percentile series across Monte Carlo iterations (min, 5th, 25th, 50th, 75th,
 * 95th, max). Daily bands have 365 values (index 0 = July 1). Monthly bands have 12
 * (index 0 = July).
 */
export interface PercentileBand {
  min: number[];
  p05: number[];
  p25: number[];
  p50: number[];
  p75: number[];
  p95: number[];
  max: number[];
}

/** Plants above each harvest threshold, grouped by the month the harvest fell in. */
export interface ThresholdByMonth {
  thresholds: number[]; // [1, 5, 10, 20]
  months: string[]; // Jul-start order, length 12
  activeMonths: string[]; // months where harvests actually land
  mean: number[][]; // [12 months][4 thresholds]
  meanPct: number[][]; // [12 months][4 thresholds], as % of plantnum
  quartiles?: number[][][]; // [12 months][4 thresholds][p25/median/p75/max]
  quartileLabels?: string[];
}

/** Mirrors wildlifeIntrusion block in baseline_fin.json / scenarios.json. */
export interface WildlifeIntrusionSettings {
  useSchedule: boolean;
  intervalDays: number;
  /** Number of plant locations per pooping event; total CFU conserved. Optional for older exports. */
  fecesDepositLocations?: 1 | 9;
  note: string;
}

/** Mirrors waterQuality block (FDA GM/STV gate for surface irrigation water). */
export interface WaterQualitySettings {
  scenario?: 'fda' | 'non_fda' | 'unmanaged';
  /** null for unmanaged water, where compliance varies by iteration. */
  meetsFda: boolean | null;
  gmLimit: number;
  stvLimit: number;
  gmMean?: number;
  gmMin?: number;
  gmMax?: number;
  stvMean?: number;
  stvMin?: number;
  stvMax?: number;
  note?: string;
}

// --- Single-scenario files (Updated_Baseline.m) ---
// baseline_fin.json and every other name in SCENARIO_JSON_FILES (lib/scenarioFiles.ts).
export interface BaselineData {
  parameter: 'baseline';
  daily: PercentileBand;
  monthly: PercentileBand & {
    irrigationPathway: number[]; // mean CFU contributed by irrigation, per month
    soilPathway: number[]; // mean CFU contributed by soil/wildlife transfer, per month
    months: string[];
    meanCrop1: number[];
    meanIrrigation: number[];
    meanSoil: number[];
    prevalencePct: number[];
  };
  summary: {
    meanCFU: number;
    /** Harvest onion-surface CFU/plant (headline KPI). Legacy exports used soil median here. */
    medianCFU: number;
    /** Year-round field-mean soil CFU (median over all days and iterations). */
    medianSoilCFU?: number;
    /** Harvest onion-surface CFU/plant (median over all plants and iterations). */
    medianOnionCFU?: number;
    maxCFU: number;
    stdCFU: number;
    lod: number;
    overallPrevalencePct: number;
    totalPlants: number;
    iterations: number;
  };
  pathwayContribution: {
    irrigationPct: number;
    soilPct: number;
  };
  /** Harvest onion-surface CFU by contamination source (proportional soil tagging). */
  sourceContribution?: {
    wildlifePct: number;
    irrigationPct: number;
    carryoverPct: number;
    note?: string;
  };
  irrigationDaily: PercentileBand;
  soilPathwayDaily: PercentileBand;
  thresholdByMonth: ThresholdByMonth;
  curingDecay: {
    k: number[];
    mpn0: number[];
    mpn14: number[];
    /** Legacy name: curing length from undercutting to harvest (same as curingDays). */
    irrStopDay: number;
    curingDays?: number;
    irrStopBeforeUndercutDays?: number;
    kMean: number;
    kStd: number;
    mpn14Mean: number;
    mpn14Std: number;
    fractionZero: number;
  };
  /** Irrigation stop before undercut + curing undercut→harvest. Optional for older exports. */
  harvestTiming?: {
    irrStopBeforeUndercutDays: number;
    curingDays: number;
    note?: string;
  };
  curingPeriod: {
    soilCFU: PercentileBand;
    daysRelativeToHarvest: number[];
    thresholdExceedance: {
      mean: number[];
      meanPct: number[];
      thresholds: number[];
      daysRelativeToHarvest: number[];
    };
  };
  onionSurface: {
    min: number[];
    p05: number[];
    p25: number[];
    p50: number[];
    p75: number[];
    p95: number[];
    max: number[];
    maxDuration: number;
    medianIrrStop: number;
    medianTotal: number;
    medianIrrigComp: number;
    medianSoilComp: number;
  };
  histograms: {
    irrigationLog10: { counts: number[]; edges: number[] };
    soilLog10: { counts: number[]; edges: number[] };
    combinedLog10: { counts: number[]; edges: number[] };
  };
  /** Additive species attribution (irrigation ON). Optional for older exports. */
  wildlifeSpecies?: {
    irrigationIncluded: boolean;
    note: string;
    both: { daily: PercentileBand };
    deerOnly: { daily: PercentileBand };
    boarOnly: { daily: PercentileBand };
    summary: {
      meanBoth: number;
      meanDeerOnly: number;
      meanBoarOnly: number;
      deerPctOfBoth: number;
      boarPctOfBoth: number;
    };
  };
  /** Manual wildlife intrusion schedule settings. Optional for older exports. */
  wildlifeIntrusion?: WildlifeIntrusionSettings;
  /** Surface water FDA GM/STV gate. Optional for older exports. */
  waterQuality?: WaterQualitySettings;
  /** Rainfall CFU gain in irrigation water. Optional for older exports. */
  rainfallRunoff?: {
    useRainfallCfuGain: boolean;
    note?: string;
  };
}

// --- scenarios.json (Scenario_Updated.m, Section 12) ---
// Fetched and stored as `scenarios` in store/dataStore.ts. No page reads it today.
export interface WildlifeSpeciesSummary {
  meanBoth: number;
  meanDeerOnly: number;
  meanBoarOnly: number;
  deerPctOfBoth: number;
  boarPctOfBoth: number;
}

export interface ScenariosData {
  irrigationOnly: { daily: PercentileBand };
  wildlifeOnly: { daily: PercentileBand };
  baseline: { daily: PercentileBand };
  /** Additive species attribution (irrigation OFF). Optional for older exports. */
  deerOnly?: { daily: PercentileBand };
  boarOnly?: { daily: PercentileBand };
  wildlifeSpecies?: {
    irrigationIncluded: boolean;
    note: string;
    both: { daily: PercentileBand };
    summary: WildlifeSpeciesSummary;
  };
  wildlifeIntrusion?: WildlifeIntrusionSettings;
  harvestTiming?: {
    irrStopBeforeUndercutDays: number;
    curingDays: number;
    note?: string;
  };
  waterQuality?: WaterQualitySettings;
}

// Shared 3-D harvest-threshold block used by intensity and prevalence sweeps.
export interface SweepThresholdByMonth {
  thresholds: number[]; // [1, 5, 10, 20]
  months: string[];
  activeMonths: string[];
  mean: number[][][]; // [levels][12 months][4 thresholds]
  meanPct: number[][][]; // [levels][12 months][4 thresholds]
  itersPerMonth: number[][]; // [levels][12 months]
  overallMean: number[][]; // [levels][4 thresholds]
  levels: string[];
}

// --- wildlife_intensity.json / irrigation_intensity.json (Section 13) ---
export interface IntensityData {
  parameter: 'wildlife_intensity' | 'irrigation_intensity';
  levels: number[]; // [0.2 ... 2.0], 10 entries
  labels: string[]; // ["20%", ..., "200%"], 10 entries
  daily: {
    min: number[][];
    p05: number[][];
    p25: number[][];
    p50: number[][];
    p75: number[][];
    p95: number[][];
    max: number[][];
  }; // each [10 levels][365 days]
  monthly: {
    min: number[][];
    p05: number[][];
    p25: number[][];
    p50: number[][];
    p75: number[][];
    p95: number[][];
    max: number[][];
  }; // each [10 levels][12 months]
  harvestDay: {
    median: number[]; // [10 levels], median soil CFU on the harvest day
    pctChangeFromBaseline: number[]; // [10 levels], vs level index 4 (100%)
  };
  thresholdByMonth: SweepThresholdByMonth;
}

// --- wildlife_prevalence.json / irrigation_prevalence.json / both_prevalence.json (Section 14) ---
// Median-only soil series; harvestOnion and thresholdByMonth are present on
// current Scenario_Updated.m exports (older files may omit them).
export interface PrevalenceData {
  parameter: 'wildlife_prevalence' | 'irrigation_prevalence' | 'both_prevalence';
  levels: number[]; // [0.0, 0.2, 0.4, 0.6, 0.8, 1.0], 6 entries
  labels: string[]; // ["0%", ..., "100%"], 6 entries
  daily: { p50: number[][] }; // [6 levels][365 days]
  monthly: { p50: number[][] }; // [6 levels][12 months]
  harvestDay: {
    median: number[]; // [6 levels]
    medHarvestDay: number;
  };
  harvestOnion?: {
    mean: number[];
    median: number[];
    max: number[];
  };
  thresholdByMonth?: SweepThresholdByMonth;
}

// Copies of the same constants in src/constants/index.ts. Nothing imports these copies;
// the components import from '@/constants'. If you change a value, change it there.
export const HARVEST_INDICES = [6, 7, 8, 9, 10]; // Jan, Feb, Mar, Apr, May in Jul-start order
export const HARVEST_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];
export const MONTH_LABELS = [
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
];
export const THRESHOLDS = [1, 5, 10, 20];
export const THRESHOLD_LABELS = ['> 1 CFU', '> 5 CFU', '> 10 CFU', '> 20 CFU'];
export const THRESHOLD_KEYS = ['gt1', 'gt5', 'gt10', 'gt20'] as const;

// --- Farm characteristics (dashboard scenario configuration; not a MATLAB export) ---
// Each union lists the values the scenario explorer offers. A value only shows data if
// resolveScenarioFilename (lib/scenarioFiles.ts) maps it to a file that loaded.
export type SoilAmendment = 'none' | 'heat_treated_poultry_pellet' | 'poultry_litter';
/** 'pig' is the dashboard value for feral swine. MATLAB's wildlife_type calls it 'boar' (baseline_boar.json). */
export type WildlifeType = 'deer' | 'pig' | 'both';
/** Random plant locations receiving each pooping event (MATLAB feces_deposit_locations). */
export type FecesDepositLocations = 1 | 9;
export type WildlifeFrequencyDays = 1 | 3 | 7;
/** Days irrigation stops before undercutting (MATLAB irr_stop_before_undercut). */
export type IrrigationStopDays = 0 | 7 | 10;
/**
 * Fraction of baseline irrigation depth across all stages (MATLAB irrigation_volume_factor).
 * lib/scenarioFiles.ts maps 0.75 and 0.25 to each other's files; see docs/DATA_FILES.md.
 */
export type IrrigationVolumeFactor = 1 | 0.75 | 0.5 | 0.25;
/**
 * Irrigation water quality. MATLAB water_quality_scenario values: fda_approved = 'fda',
 * non_fda_approved = 'non_fda', unmanaged = 'unmanaged'.
 */
export type RegulatoryStandard = 'fda_approved' | 'non_fda_approved' | 'unmanaged';
/** Days from undercutting to harvest (MATLAB curing_days; baseline = 7). */
export type CuringDays = 0 | 3 | 7 | 14;
/** Rainfall-driven irrigation CFU gain (MATLAB use_rainfall_cfu_gain). */
export type RainfallRunoff = 'with_runoff' | 'no_runoff';
/** Which wildlife control was changed last, or null. Set by applySingleParameterScenario; no component reads it. */
export type ActiveWildlifeParameter = 'wildlifeType' | 'fecesDepositLocations' | 'wildlifeFrequencyDays' | null;

export interface FarmCharacteristicsConfig {
  soilAmendment: SoilAmendment;
  wildlifeType: WildlifeType;
  fecesDepositLocations: FecesDepositLocations;
  wildlifeFrequencyDays: WildlifeFrequencyDays;
  /** Days before undercutting to stop irrigation (MATLAB irr_stop_before_undercut). */
  irrigationStopDays: IrrigationStopDays;
  /** Applied irrigation depth relative to baseline stage depths (1 = full volume). */
  irrigationVolumeFactor: IrrigationVolumeFactor;
  /** Surface water FDA GM/STV scenario, including unmanaged water with a variable outcome. */
  regulatoryStandard: RegulatoryStandard;
  curingDays: CuringDays;
  /** Rainfall runoff contribution to irrigation source CFU; with_runoff is baseline. */
  rainfallRunoff: RainfallRunoff;
  /** Only one wildlife setting can be varied at a time; others stay at baseline defaults. */
  activeWildlifeParameter: ActiveWildlifeParameter;
}

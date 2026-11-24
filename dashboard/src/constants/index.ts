/**
 * Fixed values shared by charts and pages: field facts for the sidebar, the four
 * harvest thresholds and their colors, the sweep color ramps, and the July-start
 * month layout that every array in the JSON follows.
 *
 * Where the plotted numbers come from (UGA FMRA Lab, generic E. coli QMRA for
 * Vidalia onion):
 *   model/Updated_Baseline.m writes one single-scenario JSON per run. The
 *     dashboard loads those as baseline_fin.json and the S_* / baseline_* files
 *     listed in lib/scenarioFiles.ts.
 *   model/Scenario_Updated.m writes scenarios.json and the five sweep files:
 *     intensity 20% to 200% of baseline in 10 levels, and prevalence (chance an
 *     event is contaminated) 0% to 100% in 6 levels.
 *   model/legacy/default_baseline.m is an older script whose output does not match the
 *     current JSON shape.
 *
 * What these constants assume about the model: a 1-acre field in the southeastern
 * U.S., 58,080 plants, a July-to-June year (index 0 is July), harvest in January
 * through May, and thresholds of 1, 5, 10, and 20 CFU per plant. Irrigation water
 * and wildlife feces (deer and feral swine) enter the soil first; soil transfers
 * to the onion surface daily from bulbing to harvest.
 *
 * Nothing is computed here. Contribution percentages, threshold counts, and medians
 * are read from the JSON at load time. If a MATLAB change alters the field size,
 * plant count, month order, or thresholds, edit this file by hand to match.
 *
 * Imported by: Sidebar (FIELD_INFO); HarvestBarChart (harvest months, threshold
 * keys, labels, colors); BaselinePage (HARVEST_INDICES, HARVEST_MONTH_NAMES,
 * PREVALENCE_LOD); YearRoundLineChart and PercentileBandChart (MONTH_LABELS,
 * MONTH_TICKS); lib/summaryMetrics.ts (PREVALENCE_LOD); lib/sensitivitySweeps.ts
 * (color ramps).
 */

/** Sidebar footer text. totalPlants is typed in here; it is not read from summary.totalPlants. */
export const FIELD_INFO = {
  location: 'Southeastern U.S.',
  fieldSize: '1 acre',
  totalPlants: 58080,
  fiscalYearStart: 'July 1',
};

/** Intensity level labels. Not imported anywhere; pages read `labels` from the sweep JSON. */
export const LEVELS_10 = ['20%', '40%', '60%', '80%', '100%', '120%', '140%', '160%', '180%', '200%'];
/** Position of 100% in a 10-level intensity sweep. Not imported; lib/sensitivitySweeps.ts referenceIndex() finds the '100%' label instead. */
export const BASELINE_LEVEL_IDX = 4;

/**
 * Limit for the headline prevalence KPI: percent of onions with harvest onion-surface
 * CFU >= this value. getOverallPrevalencePct trusts summary.overallPrevalencePct only
 * when summary.lod equals this number; otherwise it recomputes from the histogram.
 */
export const PREVALENCE_LOD = 10;

/**
 * The four harvest thresholds, in CFU per plant. Index i in THRESHOLDS, THRESHOLD_LABELS,
 * THRESHOLD_KEYS, THRESHOLD_COLORS, and the last axis of thresholdByMonth.mean / meanPct
 * all refer to the same threshold. THRESHOLDS itself is not imported anywhere.
 */
export const THRESHOLDS = [1, 5, 10, 20];
export const THRESHOLD_LABELS = ['> 1 CFU', '> 5 CFU', '> 10 CFU', '> 20 CFU'];
export const THRESHOLD_KEYS = ['gt1', 'gt5', 'gt10', 'gt20'] as const;
export const THRESHOLD_COLORS: Record<(typeof THRESHOLD_KEYS)[number], string> = {
  gt1: '#388E3C',
  gt5: '#1976D2',
  gt10: '#F57C00',
  gt20: '#C62828',
};

// Wildlife ramp, green, light to dark. Sweep level i uses color i (intensity: 0 = 20%, 9 = 200%).
// Used for wildlife intensity and wildlife prevalence (see colorsForSweep).
export const WILDLIFE_COLORS = [
  '#C8E6C8', '#A5D6A7', '#66BB6A', '#43A047',
  '#2E7D32', '#1B5E20', '#33691E', '#827717', '#6D4C41', '#4E342E',
];

// Irrigation ramp, blue, light to dark. Used for irrigation intensity and irrigation prevalence.
export const IRRIGATION_COLORS = [
  '#BBDEFB', '#90CAF9', '#64B5F6', '#42A5F5',
  '#1565C0', '#0D47A1', '#1A237E', '#283593', '#311B92', '#4A148C',
];

// Combined-prevalence ramp, red, light to dark. Six colors for the six prevalence levels.
export const BOTH_COLORS = [
  '#FFCDD2', '#EF9A9A', '#E57373', '#EF5350', '#C62828', '#8B0000',
];

/** Month names in the order of every 12-value array in the JSON. Index 0 is July. */
export const MONTH_LABELS = [
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
];
// X-axis tick positions for the 365-day charts: the day number (1 = July 1) near the middle
// of each month. 15 is July 15, 46 is August 15, and so on.
export const MONTH_TICKS = [15, 46, 77, 107, 138, 168, 199, 230, 258, 289, 319, 350];

// Positions of January to May in the July-start month arrays (Jul = 0, so Jan = 6 and May = 10).
// Harvest charts slice thresholdByMonth with these.
export const HARVEST_INDICES = [6, 7, 8, 9, 10];
export const HARVEST_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];

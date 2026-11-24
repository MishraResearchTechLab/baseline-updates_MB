/**
 * The five sensitivity sweeps and helpers that read one level out of a sweep file.
 *
 * SWEEPS lists the id, button label, group, and description of each sweep in menu
 * order. buildSweep(id, sources) picks the matching file from the data store and
 * returns a SweepView: the level labels, the daily median soil CFU for each level
 * (daily.p50), thresholdByMonth, and harvestDay.median. It returns null when that
 * file did not load.
 *
 * Level layout differs by sweep type. Intensity files have 10 levels (20% to 200%)
 * with 100% at index 4. Prevalence files have 6 levels (0% to 100%), so 100% is the
 * last index. referenceIndex() looks up the '100%' label instead of assuming a
 * position.
 *
 * Used by: pages/SensitivityPage.tsx and pages/ComparisonPage.tsx.
 */
import { BOTH_COLORS, IRRIGATION_COLORS, WILDLIFE_COLORS } from '@/constants';
import type { IntensityData, PrevalenceData, SweepThresholdByMonth } from '@/types';

export type SweepId =
  | 'wildlife_intensity'
  | 'irrigation_intensity'
  | 'wildlife_prevalence'
  | 'irrigation_prevalence'
  | 'both_prevalence';

/** Sweep menu in display order. Descriptions are shown under the selector. */
export const SWEEPS: {
  id: SweepId;
  label: string;
  group: 'Intensity' | 'Prevalence';
  description: string;
}[] = [
  {
    id: 'wildlife_intensity',
    label: 'Wildlife intensity',
    group: 'Intensity',
    description: 'Wildlife fecal load 20–200%; irrigation held at 100%.',
  },
  {
    id: 'irrigation_intensity',
    label: 'Irrigation intensity',
    group: 'Intensity',
    description: 'Irrigation CFU 20–200%; wildlife held at 100%.',
  },
  {
    id: 'wildlife_prevalence',
    label: 'Wildlife prevalence',
    group: 'Prevalence',
    description: 'Chance a wildlife event is contaminated, 0–100%.',
  },
  {
    id: 'irrigation_prevalence',
    label: 'Irrigation prevalence',
    group: 'Prevalence',
    description: 'Chance an irrigation event is contaminated, 0–100%.',
  },
  {
    id: 'both_prevalence',
    label: 'Combined prevalence',
    group: 'Prevalence',
    description: 'Both sources share the same contamination probability.',
  },
];

// Stand-ins for missing rows, so a chart still draws (flat at zero) instead of crashing.
const EMPTY_DAYS = Array.from({ length: 365 }, () => 0);
const EMPTY_MONTH_THRESH = Array.from({ length: 12 }, () => [0, 0, 0, 0]);

/** Daily median soil CFU for one level (365 values), or 365 zeros if the row is missing. */
export function dailyRow(rows: number[][] | undefined, idx: number): number[] {
  const row = rows?.[idx];
  return Array.isArray(row) && row.length > 0 ? row : EMPTY_DAYS;
}

/**
 * Percent of plants above each threshold for one level, shaped [12 months][4 thresholds].
 * Returns all zeros when thresholdByMonth.meanPct is missing (some older prevalence files).
 */
export function monthThreshRow(block: SweepThresholdByMonth | undefined, idx: number): number[][] {
  const level = block?.meanPct?.[idx];
  if (!Array.isArray(level) || level.length === 0) return EMPTY_MONTH_THRESH;
  return level;
}

/** Color ramp for a sweep; level i uses color i. Both wildlife sweeps use the green ramp. */
export function colorsForSweep(id: SweepId): string[] {
  if (id === 'irrigation_intensity' || id === 'irrigation_prevalence') return IRRIGATION_COLORS;
  if (id === 'both_prevalence') return BOTH_COLORS;
  return WILDLIFE_COLORS;
}

/** Index of the '100%' label: 4 for intensity, 5 (the last) for prevalence. Falls back to the last index. */
export function referenceIndex(labels: string[]): number {
  const exact = labels.findIndex((label) => label === '100%');
  return exact >= 0 ? exact : Math.max(0, labels.length - 1);
}

/** One sweep, flattened to the fields the pages plot. Arrays are indexed by level. */
export interface SweepView {
  id: SweepId;
  title: string;
  description: string;
  labels: string[];
  dailyP50: number[][];
  thresholdByMonth?: SweepThresholdByMonth;
  harvestMedian?: number[];
}

/** The five sweep slots from store/dataStore.ts. A slot is null when its file did not load. */
export interface SweepSources {
  wildlife: IntensityData | null;
  irrigation: IntensityData | null;
  wildlifePrevalence: PrevalenceData | null;
  irrigationPrevalence: PrevalenceData | null;
  bothPrevalence: PrevalenceData | null;
}

/** SweepView for `id`, or null when that sweep's file is not loaded. The five branches differ only in the source slot. */
export function buildSweep(id: SweepId, sources: SweepSources): SweepView | null {
  const meta = SWEEPS.find((s) => s.id === id);
  if (!meta) return null;

  if (id === 'wildlife_intensity' && sources.wildlife) {
    return {
      id,
      title: meta.label,
      description: meta.description,
      labels: sources.wildlife.labels,
      dailyP50: sources.wildlife.daily.p50,
      thresholdByMonth: sources.wildlife.thresholdByMonth,
      harvestMedian: sources.wildlife.harvestDay.median,
    };
  }
  if (id === 'irrigation_intensity' && sources.irrigation) {
    return {
      id,
      title: meta.label,
      description: meta.description,
      labels: sources.irrigation.labels,
      dailyP50: sources.irrigation.daily.p50,
      thresholdByMonth: sources.irrigation.thresholdByMonth,
      harvestMedian: sources.irrigation.harvestDay.median,
    };
  }
  if (id === 'wildlife_prevalence' && sources.wildlifePrevalence) {
    return {
      id,
      title: meta.label,
      description: meta.description,
      labels: sources.wildlifePrevalence.labels,
      dailyP50: sources.wildlifePrevalence.daily.p50,
      thresholdByMonth: sources.wildlifePrevalence.thresholdByMonth,
      harvestMedian: sources.wildlifePrevalence.harvestDay.median,
    };
  }
  if (id === 'irrigation_prevalence' && sources.irrigationPrevalence) {
    return {
      id,
      title: meta.label,
      description: meta.description,
      labels: sources.irrigationPrevalence.labels,
      dailyP50: sources.irrigationPrevalence.daily.p50,
      thresholdByMonth: sources.irrigationPrevalence.thresholdByMonth,
      harvestMedian: sources.irrigationPrevalence.harvestDay.median,
    };
  }
  if (id === 'both_prevalence' && sources.bothPrevalence) {
    return {
      id,
      title: meta.label,
      description: meta.description,
      labels: sources.bothPrevalence.labels,
      dailyP50: sources.bothPrevalence.daily.p50,
      thresholdByMonth: sources.bothPrevalence.thresholdByMonth,
      harvestMedian: sources.bothPrevalence.harvestDay.median,
    };
  }
  return null;
}

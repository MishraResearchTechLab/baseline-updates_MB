/**
 * File names for the five sensitivity sweeps written by new_scenario/Scenario_Updated.m.
 *
 * store/dataStore.ts loads each sweep from SENSITIVITY_CANONICAL_FILES in
 * public/data/ first. Only if that request fails does it try the
 * SENSITIVITY_TEST_FILES name in public/data/export_fin_Sensitivity/. The
 * _pond_well_50pct suffix is what Scenario_Updated.m adds when use_pond_well_blend is
 * on. Both copies exist in the repo today and are byte-identical.
 *
 * Scenario_Updated.m writes into export/ under MATLAB's working directory and does not
 * copy anything into the dashboard. Copy the files into public/data/ by hand.
 */
import { withBase } from '@/lib/publicUrl';

/** First choice: plain names directly in public/data/. */
export const SENSITIVITY_CANONICAL_FILES = {
  wildlifeIntensity: 'wildlife_intensity.json',
  irrigationIntensity: 'irrigation_intensity.json',
  wildlifePrevalence: 'wildlife_prevalence.json',
  irrigationPrevalence: 'irrigation_prevalence.json',
  bothPrevalence: 'both_prevalence.json',
} as const;

/** Fallback: pond/well-blend names under public/data/export_fin_Sensitivity/. */
export const SENSITIVITY_TEST_FILES = {
  wildlifeIntensity: 'wildlife_intensity_pond_well_50pct.json',
  irrigationIntensity: 'irrigation_intensity_pond_well_50pct.json',
  wildlifePrevalence: 'wildlife_prevalence_pond_well_50pct.json',
  irrigationPrevalence: 'irrigation_prevalence_pond_well_50pct.json',
  bothPrevalence: 'both_prevalence_pond_well_50pct.json',
} as const;

const TEST_EXPORT_SEGMENTS = ['data', 'export_fin_Sensitivity'] as const;

/**
 * URL of a fallback sweep file. Each path segment is encoded on its own, so a space in
 * a name becomes %20 while the slashes between segments stay slashes.
 */
export function sensitivityTestDataUrl(filename: string): string {
  return withBase([...TEST_EXPORT_SEGMENTS, filename].map(encodeURIComponent).join('/'));
}

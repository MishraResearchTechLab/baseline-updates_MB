/**
 * The two harvest KPIs on the Baseline page and on each Scenario Comparison card:
 * median onion-surface CFU per onion, and the percent of onions at or above
 * PREVALENCE_LOD (10 CFU).
 *
 * Each getter uses the value MATLAB wrote into `summary` when it is there. Older
 * exports lack it, so the getter rebuilds the number from histograms.combinedLog10:
 * counts of positive harvest onion-surface CFU, binned by log10, across all plants and
 * iterations. Plants not in the histogram are treated as 0 CFU.
 *
 * scripts/patch-median-onion-json.mjs has its own copy of medianOnionCFUFromHistogram.
 * Change both together.
 *
 * Used by: pages/BaselinePage.tsx and pages/ScenarioComparisonPage.tsx.
 */
import { PREVALENCE_LOD } from '@/constants';
import type { BaselineData } from '@/types';

type LogHistogram = { counts: number[]; edges: number[] };

/**
 * Approximate median harvest onion-surface CFU per plant from the log10 histogram.
 * n = iterations x plants. Plants missing from the histogram (n minus the bin total)
 * count as 0 CFU. Each bin stands for its geometric midpoint, sqrt(10^lo * 10^hi). The
 * result is the mean of the values at positions n/2 and n/2 + 1, so it is only as
 * precise as the bin width.
 */
export function medianOnionCFUFromHistogram(
  summary: BaselineData['summary'],
  histogram: LogHistogram,
): number {
  const { counts, edges } = histogram;
  const n = summary.iterations * summary.totalPlants;
  if (n <= 0 || counts.length === 0) return 0;

  const nPositive = counts.reduce((sum, c) => sum + c, 0);
  const nZero = n - nPositive;

  const pos1 = n / 2;
  const pos2 = n / 2 + 1;
  // Zero-CFU plants sort first, so the running count starts at nZero.
  let cum = nZero;
  let v1: number | null = pos1 <= nZero ? 0 : null;
  let v2: number | null = pos2 <= nZero ? 0 : null;

  for (let i = 0; i < counts.length; i++) {
    const logLo = edges[i];
    const logHi = edges[i + 1];
    const cfu = Math.sqrt(10 ** logLo * 10 ** logHi);
    cum += counts[i];
    if (v1 === null && pos1 <= cum) v1 = cfu;
    if (v2 === null && pos2 <= cum) v2 = cfu;
  }

  if (v1 === null || v2 === null) return 0;
  return (v1 + v2) / 2;
}

/**
 * Percent (0 to 100) of all plants with harvest onion-surface CFU >= lod. MATLAB uses the
 * same >= rule. Bins entirely above log10(lod) count in full. The one bin that straddles
 * log10(lod) counts the share of its log width above the line, which is an estimate.
 */
export function prevalenceAtLodFromHistogram(
  summary: BaselineData['summary'],
  histogram: LogHistogram,
  lod: number,
): number {
  const { counts, edges } = histogram;
  const total = summary.iterations * summary.totalPlants;
  if (total <= 0 || counts.length === 0) return 0;

  const lodLog = Math.log10(lod);
  let nAtOrAboveLod = 0;

  for (let i = 0; i < counts.length; i++) {
    const logLo = edges[i];
    const logHi = edges[i + 1];
    if (logHi <= lodLog) continue;
    if (logLo >= lodLog) {
      nAtOrAboveLod += counts[i];
    } else {
      const frac = (logHi - lodLog) / (logHi - logLo);
      nAtOrAboveLod += counts[i] * frac;
    }
  }

  return (nAtOrAboveLod / total) * 100;
}

/**
 * Prevalence KPI. Uses summary.overallPrevalencePct only when summary.lod equals
 * PREVALENCE_LOD, since MATLAB may have used a different limit. Otherwise rebuilds from
 * the histogram, and falls back to the stored value when there is no histogram.
 */
export function getOverallPrevalencePct(data: BaselineData): number {
  const lod = PREVALENCE_LOD;
  if (typeof data.summary.overallPrevalencePct === 'number' && data.summary.lod === lod) {
    return data.summary.overallPrevalencePct;
  }
  if (data.histograms?.combinedLog10?.counts?.length) {
    return prevalenceAtLodFromHistogram(data.summary, data.histograms.combinedLog10, lod);
  }
  return data.summary.overallPrevalencePct;
}

/**
 * Median KPI. Uses summary.medianOnionCFU when present. The other two branches both
 * rebuild from the histogram; the medianSoilCFU check does not change the result.
 * summary.medianCFU is never read, because older exports stored the soil median there.
 */
export function getMedianOnionCFUPerPlant(data: BaselineData): number {
  if (typeof data.summary.medianOnionCFU === 'number') {
    return data.summary.medianOnionCFU;
  }
  if (typeof data.summary.medianSoilCFU === 'number') {
    return medianOnionCFUFromHistogram(data.summary, data.histograms.combinedLog10);
  }
  return medianOnionCFUFromHistogram(data.summary, data.histograms.combinedLog10);
}

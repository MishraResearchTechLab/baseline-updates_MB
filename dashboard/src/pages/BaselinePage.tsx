/**
 * BaselinePage: the "Baseline & Scenarios" sidebar tab (page id `baseline`).
 *
 * Shows one farm scenario at a time. The FarmCharacteristics panel at the top writes
 * the selection into useScenarioStore().farmCharacteristics. This page turns that
 * selection into a filename with resolveScenarioFilename (lib/scenarioFiles.ts) and
 * reads the matching JSON from useDataStore().scenarioCache. Nothing is fetched here;
 * every scenario file was loaded once at startup by loadData().
 *
 * What it renders from the selected BaselineData JSON:
 *   - Two KPI cards. Median onion-surface CFU per onion (getMedianOnionCFUPerPlant,
 *     summary.medianOnionCFU or the combinedLog10 histogram) and percent of onions at
 *     or above PREVALENCE_LOD = 10 CFU (getOverallPrevalencePct).
 *   - Source split donut from sourceContribution (irrigation, wildlife, carryover).
 *   - Year-round soil line from daily.p50 (365 values, day 1 = July 1).
 *   - Harvest bars from thresholdByMonth.meanPct (January to May, four thresholds).
 *   - A takeaway list, including the peak harvest month from thresholdByMonth.mean.
 *
 * Local state: none. The page re-renders when the scenario store changes.
 *
 * Things to know:
 *   - The takeaway text always calls irrigation the "Main source" and wildlife the
 *     "Secondary source". Only the percentages come from the file; the page does not
 *     compare them to pick the order.
 *   - If sourceContribution is missing (older exports), the donut and the first two
 *     takeaways are replaced by a "Re-export" note and the remaining item is numbered 1.
 *   - "Multiple farm characteristics differ" appears only when more than one control
 *     differs from the defaults. The store resets the others on every click, so a user
 *     cannot normally reach that state.
 * See docs/USER_GUIDE.md, section "Baseline and scenarios".
 */
import { FarmCharacteristics } from '@/components/FarmCharacteristics';
import { MetricCard } from '@/components/ui/MetricCard';
import { HarvestBarChart } from '@/components/charts/HarvestBarChart';
import { YearRoundLineChart } from '@/components/charts/YearRoundLineChart';
import { SourceDonut } from '@/components/charts/SourceDonut';
import { BarChart3 } from 'lucide-react';
import { HARVEST_INDICES, HARVEST_MONTH_NAMES, PREVALENCE_LOD } from '@/constants';
import { resolveScenarioFilename } from '@/lib/scenarioFiles';
import { getMedianOnionCFUPerPlant, getOverallPrevalencePct } from '@/lib/summaryMetrics';
import { useDataStore } from '@/store/dataStore';
import { isFarmCharacteristicsDefault, useScenarioStore } from '@/store/scenarioStore';
import type { BaselineData } from '@/types';

// Short month names from HARVEST_MONTH_NAMES mapped to the full names used in the takeaway text.
const HARVEST_MONTH_FULL: Record<string, string> = {
  Jan: 'January',
  Feb: 'February',
  Mar: 'March',
  Apr: 'April',
  May: 'May',
};

/**
 * Returns the harvest month (Jan to May) with the highest mean number of plants above a
 * threshold. thresholdByMonth.mean is indexed [month][threshold], with month 0 = July,
 * so HARVEST_INDICES (6 to 10) picks January to May. Threshold index 0 is "> 1 CFU".
 * A missing value counts as 0. Ties keep the earlier month.
 */
function peakRiskMonth(baseline: BaselineData, thresholdIdx = 0): string {
  let best = HARVEST_MONTH_NAMES[0];
  let bestVal = -Infinity;
  HARVEST_INDICES.forEach((monthIdx, i) => {
    const val = baseline.thresholdByMonth.mean[monthIdx]?.[thresholdIdx] ?? 0;
    if (val > bestVal) {
      bestVal = val;
      best = HARVEST_MONTH_NAMES[i];
    }
  });
  return best;
}

export function BaselinePage() {
  const farmCharacteristics = useScenarioStore((s) => s.farmCharacteristics);
  const getScenarioData = useDataStore((s) => s.getScenarioData);
  // Cache lookup: the selection is turned into a filename, then the parsed JSON for that file.
  // Null if no file matches the selection or the file failed to load.
  const scenarioData = getScenarioData(farmCharacteristics);
  const isBaseline = isFarmCharacteristicsDefault(farmCharacteristics);
  const hasResults = scenarioData !== null;
  // resolveScenarioFilename returns null when two or more settings differ from the defaults,
  // or when a single changed value has no mapped file. Both cases show the first message below.
  const missingFilename = resolveScenarioFilename(farmCharacteristics) === null && !isBaseline;

  // No data for this selection: keep the controls visible so the user can pick something else.
  if (!hasResults) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-uga-black">Baseline Model</h2>
          <p className="text-lg text-uga-dark-gray">
            The baseline represents the reference production scenario used throughout the dashboard. When you change
            one variable, all other variables remain at their baseline levels unless otherwise specified.
          </p>
        </div>
        <FarmCharacteristics />
        <div className="rounded-md border border-uga-card-border bg-white px-4 py-3 text-lg text-uga-dark-gray">
          {missingFilename
            ? 'Multiple farm characteristics differ from baseline at once. Change one setting at a time to view pre-run scenario results.'
            : 'Scenario results are not available for the current selection.'}
        </div>
      </div>
    );
  }

  const { summary, sourceContribution, daily } = scenarioData;
  const medianOnionCFU = getMedianOnionCFUPerPlant(scenarioData);
  const overallPrevalencePct = getOverallPrevalencePct(scenarioData);
  const peakMonth = peakRiskMonth(scenarioData);
  // sourceContribution is optional in the JSON type; older exports do not have it.
  const hasSourceContribution = sourceContribution !== undefined;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-uga-black">
          {isBaseline ? 'Baseline Model' : 'Farm Characteristic Scenario'}
        </h2>
        <p className="text-lg text-uga-dark-gray">
          {isBaseline
            ? 'The baseline represents the reference production scenario used throughout the dashboard. When you change one variable, all other variables remain at their baseline levels unless otherwise specified.'
            : `Single-parameter change from baseline; all other farm characteristics held at baseline defaults. Based on ${summary.iterations.toLocaleString()} simulation runs and ${summary.totalPlants.toLocaleString()} plants.`}
        </p>
      </div>

      <FarmCharacteristics />

      {/* KPI groups */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        <div className="flex h-full flex-col">
          <h3 className="mb-3 text-lg font-semibold text-uga-black">Predicted Harvest Outcomes</h3>
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
            <MetricCard
              className="h-full"
              label="Predicted E. coli per onion at harvest"
              value={medianOnionCFU.toFixed(3)}
              unit="CFU/onion"
              subtext="Median onion-surface generic E. coli across all plants and simulation runs"
            />
            <MetricCard
              className="h-full"
              label="Predicted contaminated onions at harvest"
              value={overallPrevalencePct.toFixed(3)}
              unit="%"
              subtext={`Percent of onions with generic E. coli \u2265 ${PREVALENCE_LOD} CFU/onion`}
            />
          </div>
        </div>

        <div className="flex h-full flex-col">
          <h3 className="mb-3 text-lg font-semibold text-uga-black">Estimated Source Contribution</h3>
          {hasSourceContribution ? (
            <SourceDonut
              className="min-h-0 flex-1"
              irrigationPct={sourceContribution.irrigationPct}
              wildlifePct={sourceContribution.wildlifePct}
              carryoverPct={sourceContribution.carryoverPct}
            />
          ) : (
            <div className="flex-1 rounded-md border border-uga-card-border bg-white px-4 py-3 text-lg text-uga-dark-gray">
              Re-export baseline JSON to populate source attribution (wildlife / irrigation / carryover).
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <YearRoundLineChart
          title="Predicted Soil Generic E. coli Over the Production Year"
          subtitle="Median modeled soil generic E. coli across all simulation runs"
          lines={[{ data: daily.p50, color: '#BA0C2F', label: 'Median Soil CFU', bold: true }]}
          height={400}
        />
        <HarvestBarChart
          threshByMonth={scenarioData.thresholdByMonth.meanPct}
          title="Predicted Harvest Contamination by Month and Threshold"
          subtitle="Percent of onions exceeding selected generic E. coli thresholds by harvest month"
        />
      </div>

      <div className="rounded-md border border-l-4 border-uga-card-border border-l-uga-red bg-uga-red/5 p-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-uga-red/15 text-uga-red">
            <BarChart3 size={16} />
          </span>
          <h3 className="text-lg font-semibold text-uga-red">Key Takeaways</h3>
        </div>
        <ol className="mt-3 space-y-2">
          {/* Fixed wording: irrigation is always labeled main and wildlife secondary, whatever the percentages are. */}
          {hasSourceContribution && (
            <>
              <li className="flex items-start gap-2.5 text-lg leading-relaxed text-uga-dark-gray">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-uga-red/15 text-base font-semibold text-uga-red">
                  1
                </span>
                <span>
                  Main source:{' '}
                  <strong className="font-semibold text-uga-red">
                    Irrigation water ({sourceContribution.irrigationPct.toFixed(1)}%)
                  </strong>
                </span>
              </li>
              <li className="flex items-start gap-2.5 text-lg leading-relaxed text-uga-dark-gray">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-uga-red/15 text-base font-semibold text-uga-red">
                  2
                </span>
                <span>
                  Secondary source:{' '}
                  <strong className="font-semibold text-uga-red">
                    Wildlife ({sourceContribution.wildlifePct.toFixed(1)}%)
                  </strong>
                </span>
              </li>
            </>
          )}
          <li className="flex items-start gap-2.5 text-lg leading-relaxed text-uga-dark-gray">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-uga-red/15 text-base font-semibold text-uga-red">
              {hasSourceContribution ? 3 : 1}
            </span>
            <span>
              Highest harvest contamination month:{' '}
              <strong className="font-semibold text-uga-red">
                {HARVEST_MONTH_FULL[peakMonth] ?? peakMonth}
              </strong>{' '}
              for onions exceeding &gt;1 CFU
            </span>
          </li>
        </ol>
      </div>
    </div>
  );
}

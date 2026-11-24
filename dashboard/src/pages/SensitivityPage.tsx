/**
 * SensitivityPage: the "Sensitivity Analysis" sidebar tab (page id `sensitivity`).
 *
 * Shows one sweep at one level, next to the reference level of the same sweep.
 * The five sweeps (wildlife intensity, irrigation intensity, wildlife prevalence,
 * irrigation prevalence, combined prevalence) are defined in lib/sensitivitySweeps.ts.
 *
 * Reads from useDataStore: wildlife, irrigation, wildlifePrevalence,
 * irrigationPrevalence, bothPrevalence. These are the five sweep JSON files loaded at
 * startup (wildlife_intensity.json and the others; see docs/DATA_FILES.md). From the
 * chosen file it uses labels, daily.p50[level], thresholdByMonth.meanPct[level], and
 * harvestDay.median[level].
 *
 * Local state: `sweepId` (which sweep button is active) and `levelIdx` (slider
 * position). This state is not saved in any store, so leaving the tab resets it.
 *
 * Things to know:
 *   - The reference level is the label "100%". Intensity sweeps (20% to 200%) have it at
 *     index 4. Prevalence sweeps (0% to 100%) have it at the last index, 5.
 *   - "Median soil CFU on harvest day" is harvestDay.median: a soil value. It is not the
 *     onion-surface KPI shown on the Baseline page.
 *   - A sweep whose file did not load has a disabled button. If every file is missing,
 *     the page shows only a "not available" card.
 *   - Missing rows are drawn as zeros (dailyRow, monthThreshRow), and the insight box says
 *     the harvest bars were not in the JSON when thresholdByMonth is absent.
 * See docs/USER_GUIDE.md, section "Sensitivity".
 */
import { useEffect, useMemo, useState } from 'react';
import { HarvestBarChart } from '@/components/charts/HarvestBarChart';
import { YearRoundLineChart } from '@/components/charts/YearRoundLineChart';
import { Card, CardContent } from '@/components/ui/Card';
import { InsightBox } from '@/components/ui/InsightBox';
import { MetricCard } from '@/components/ui/MetricCard';
import { cn } from '@/lib/utils';
import {
  SWEEPS,
  buildSweep,
  colorsForSweep,
  dailyRow,
  monthThreshRow,
  referenceIndex,
  type SweepId,
  type SweepSources,
} from '@/lib/sensitivitySweeps';
import { useDataStore } from '@/store/dataStore';

export function SensitivityPage() {
  const wildlife = useDataStore((s) => s.wildlife);
  const irrigation = useDataStore((s) => s.irrigation);
  const wildlifePrevalence = useDataStore((s) => s.wildlifePrevalence);
  const irrigationPrevalence = useDataStore((s) => s.irrigationPrevalence);
  const bothPrevalence = useDataStore((s) => s.bothPrevalence);

  // Opens on wildlife intensity at index 4 (100%). The effect below moves the slider to the
  // reference level of whichever sweep is picked, including on first render.
  // If no wildlife intensity file loaded (neither copy), `sweep` is null on first render: the sweep buttons
  // show, but no charts appear until the user picks a sweep that did load.
  const [sweepId, setSweepId] = useState<SweepId>('wildlife_intensity');
  const [levelIdx, setLevelIdx] = useState(4);

  // Bundle the five store slices so buildSweep can pick one by id.
  const sources = useMemo<SweepSources>(
    () => ({ wildlife, irrigation, wildlifePrevalence, irrigationPrevalence, bothPrevalence }),
    [wildlife, irrigation, wildlifePrevalence, irrigationPrevalence, bothPrevalence],
  );

  // The selected sweep as { labels, dailyP50, thresholdByMonth, harvestMedian }, or null if its file is missing.
  const sweep = useMemo(() => buildSweep(sweepId, sources), [sweepId, sources]);

  useEffect(() => {
    if (!sweep) return;
    setLevelIdx(referenceIndex(sweep.labels));
    // Reset only when the sweep family changes, not when the slider moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sweepId]);

  const loadedCount = [wildlife, irrigation, wildlifePrevalence, irrigationPrevalence, bothPrevalence].filter(
    Boolean,
  ).length;

  if (loadedCount === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-uga-black">Sensitivity Analysis</h2>
          <p className="text-lg text-uga-dark-gray">
            Full-gradient view across intensity and prevalence levels for both contamination sources.
          </p>
        </div>
        <Card className="border-uga-warning/40 bg-uga-warning/5">
          <CardContent className="py-12 text-center text-lg text-uga-dark-gray">
            Sensitivity JSON files are not available. Copy a Scenario_Updated.m export into{' '}
            <code className="rounded bg-uga-mid-gray/60 px-1 py-0.5">dashboard/public/data/</code>.
          </CardContent>
        </Card>
      </div>
    );
  }

  // Derived values for the current sweep and slider position.
  // safeIdx clamps the slider to the label range, since sweeps have 10 or 6 levels.
  // The selected line color comes from the sweep's ramp in constants/index.ts (green for
  // wildlife, blue for irrigation, red for combined). The index is capped at the ramp length.
  // The reference line is always dark gray and dashed, and is drawn only when the slider
  // is away from the reference level.
  const labels = sweep?.labels ?? [];
  const safeIdx = Math.min(Math.max(levelIdx, 0), Math.max(labels.length - 1, 0));
  const selectedLabel = labels[safeIdx] ?? '—';
  const refIdx = sweep ? referenceIndex(sweep.labels) : 0;
  const refLabel = labels[refIdx] ?? '100%';
  const showReference = sweep != null && safeIdx !== refIdx;
  const palette = colorsForSweep(sweepId);
  const selectedColor = palette[Math.min(safeIdx, palette.length - 1)];
  const selectedDaily = dailyRow(sweep?.dailyP50, safeIdx);
  const referenceDaily = dailyRow(sweep?.dailyP50, refIdx);
  const selectedThresh = monthThreshRow(sweep?.thresholdByMonth, safeIdx);
  const referenceThresh = monthThreshRow(sweep?.thresholdByMonth, refIdx);
  const harvestMedian = sweep?.harvestMedian?.[safeIdx];
  const harvestMedianRef = sweep?.harvestMedian?.[refIdx];
  const meta = SWEEPS.find((s) => s.id === sweepId);

  const yearRoundLines = [
    {
      data: selectedDaily,
      color: selectedColor,
      label: `${meta?.label ?? 'Selected'} ${selectedLabel}`,
      bold: true,
    },
    ...(showReference
      ? [
          {
            data: referenceDaily,
            color: '#4A4A4A',
            label: `Reference ${refLabel}`,
            dashed: true,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-uga-black">Sensitivity Analysis</h2>
        <p className="text-lg text-uga-dark-gray">
          Step through each intensity or prevalence level and compare year-round soil CFU and harvest
          threshold exceedance to the 100% reference.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-5">
          <div>
            <p className="mb-2 text-base font-semibold text-uga-black">Sensitivity sweep</p>
            <div className="flex flex-wrap gap-2">
              {SWEEPS.map((item) => {
                // A sweep button is disabled when its JSON file did not load.
                const available = Boolean(buildSweep(item.id, sources));
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!available}
                    onClick={() => setSweepId(item.id)}
                    className={cn(
                      'rounded-md border px-3 py-1.5 text-base transition-colors',
                      sweepId === item.id
                        ? 'border-uga-red bg-uga-red text-white'
                        : 'border-uga-card-border bg-white text-uga-black hover:border-uga-red/50',
                      !available && 'cursor-not-allowed opacity-40 hover:border-uga-card-border',
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-base text-uga-dark-gray">{meta?.description}</p>
          </div>

          {sweep && labels.length > 0 && (
            <div>
              <div className="mb-2 flex items-end justify-between gap-3">
                <p className="text-base font-semibold text-uga-black">Level</p>
                <p className="text-lg font-semibold text-uga-red">{selectedLabel}</p>
              </div>
              <input
                type="range"
                min={0}
                max={labels.length - 1}
                step={1}
                value={safeIdx}
                onChange={(e) => setLevelIdx(Number(e.target.value))}
                className={cn(
                  'h-6 w-full cursor-pointer appearance-none bg-transparent',
                  '[&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-uga-mid-gray',
                  '[&::-webkit-slider-thumb]:-mt-[5px] [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-[18px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-uga-red',
                  '[&::-moz-range-track]:h-2 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-uga-mid-gray',
                  '[&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-[18px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-uga-red',
                )}
                aria-label={`${meta?.label ?? 'Sensitivity'} level`}
              />
              <div className="relative mt-1 h-7 text-sm text-uga-dark-gray">
                {labels.map((label, i) => {
                  // Clickable tick labels under the slider. The 18px term lines each label up with
                  // the center of the 18px slider thumb at that position.
                  const ratio = labels.length <= 1 ? 0 : i / (labels.length - 1);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setLevelIdx(i)}
                      style={{ left: `calc(${ratio * 100}% + ${(0.5 - ratio) * 18}px)` }}
                      className={cn(
                        'absolute -translate-x-1/2 whitespace-nowrap',
                        i === safeIdx ? 'font-semibold text-uga-red' : 'hover:text-uga-black',
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {sweep && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <MetricCard label="Selected level" value={selectedLabel} />
            <MetricCard
              label="Median soil CFU on harvest day"
              value={harvestMedian != null ? harvestMedian.toFixed(2) : '—'}
            />
            <MetricCard
              label={`Reference ${refLabel} harvest-day CFU`}
              value={harvestMedianRef != null ? harvestMedianRef.toFixed(2) : '—'}
            />
          </div>

          <YearRoundLineChart
            title={`Year-Round Soil CFU: ${meta?.label ?? ''} ${selectedLabel}`}
            subtitle={
              showReference
                ? `Median soil CFU at ${selectedLabel} versus the ${refLabel} reference`
                : `Median soil CFU at the ${selectedLabel} reference level`
            }
            lines={yearRoundLines}
          />

          <div className={cn('grid grid-cols-1 items-stretch gap-4', showReference && 'lg:grid-cols-2')}>
            <HarvestBarChart
              threshByMonth={selectedThresh}
              title={`Harvest Contamination at ${selectedLabel}`}
              subtitle="% of plants exceeding 1 / 5 / 10 / 20 CFU on the onion surface (Jan–May)"
              headerClassName={showReference ? 'min-h-36' : undefined}
            />
            {showReference && (
              <HarvestBarChart
                threshByMonth={referenceThresh}
                title={`Harvest Contamination at reference ${refLabel}`}
                subtitle="Same thresholds at the 100% level of this sweep, for comparison"
                headerClassName="min-h-36"
              />
            )}
          </div>

          <InsightBox>
            {sweep.thresholdByMonth
              ? showReference
                ? `Move the slider to compare each ${meta?.label.toLowerCase() ?? 'level'} against ${refLabel}. The year-round line and harvest bars update together.`
                : `This is the ${refLabel} reference for ${meta?.label.toLowerCase() ?? 'this sweep'}. Slide away from 100% to overlay the comparison line and show both harvest charts.`
              : 'Year-round soil CFU is available for this sweep, but harvest threshold bars were not in the JSON.'}
          </InsightBox>
        </>
      )}
    </div>
  );
}

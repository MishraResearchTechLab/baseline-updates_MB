/**
 * HarvestBarChart
 *
 * Grouped bar chart of "percent of onions above a CFU threshold" for the five
 * harvest months, January through May. Each month gets four bars: > 1, > 5,
 * > 10 and > 20 CFU per onion (green, blue, orange, red, from THRESHOLD_COLORS
 * in constants/index.ts).
 *
 * Data: `threshByMonth` is a 12 x 4 array in July-start month order, the same
 * shape as `thresholdByMonth.meanPct` in the scenario and sweep JSON files.
 * The chart reads only rows 6 to 10 (HARVEST_INDICES), which are Jan to May
 * when index 0 is July. A missing row is drawn as four zero bars.
 *
 * The Y axis is fixed at 0 to 100%. The legend is drawn by ChartLegend so its
 * order matches the bars, and the tooltip is sorted the same way.
 *
 * Used by: BaselinePage, SensitivityPage, ComparisonPage, ScenarioComparisonPage.
 */
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartLegend } from './ChartLegend';
import { Card, CardContent, CardHeader, CardSubtitle, CardTitle } from '@/components/ui/Card';
import { HARVEST_INDICES, HARVEST_MONTH_NAMES, THRESHOLD_COLORS, THRESHOLD_KEYS, THRESHOLD_LABELS } from '@/constants';

interface HarvestBarChartProps {
  /**
   * [12 months][4 thresholds] in July-start month order, matching
   * `thresholdByMonth.meanPct`. Values are percents (0 to 100).
   */
  threshByMonth: number[][];
  /** Card title. "E. coli" in it is italicized by CardTitle. */
  title: string;
  subtitle?: string;
  /** Extra classes for the card header, e.g. a colored band on comparison cards. */
  headerClassName?: string;
}

/** Y axis ticks: one decimal place. */
function formatAxisPct(v: number): string {
  return `${v.toFixed(1)}%`;
}

/** Tooltip values: three decimal places, because many harvest percents are well under 1%. */
function formatTooltipPct(v: number): string {
  return `${v.toFixed(3)}%`;
}

/** Sort key for tooltip rows so they list > 1 CFU first and > 20 CFU last. */
function thresholdItemOrder(dataKey: unknown): number {
  const idx = THRESHOLD_KEYS.indexOf(dataKey as (typeof THRESHOLD_KEYS)[number]);
  return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
}

export function HarvestBarChart({ threshByMonth, title, subtitle, headerClassName }: HarvestBarChartProps) {
  // One object per harvest month. HARVEST_INDICES maps Jan..May to rows 6..10
  // of the July-start array. gt1..gt20 are the four threshold columns.
  const chartData = HARVEST_MONTH_NAMES.map((month, i) => {
    const row = threshByMonth[HARVEST_INDICES[i]] ?? [0, 0, 0, 0];
    return {
      month,
      gt1: row[0] ?? 0,
      gt5: row[1] ?? 0,
      gt10: row[2] ?? 0,
      gt20: row[3] ?? 0,
    };
  });

  return (
    <Card className="h-full">
      <CardHeader className={headerClassName}>
        <CardTitle>{title}</CardTitle>
        {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={chartData} margin={{ top: 28, right: 20, bottom: 40, left: 48 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
            <XAxis
              dataKey="month"
              label={{ value: 'Harvest month', position: 'insideBottom', offset: -14, fontSize: 20 }}
              tick={{ fontSize: 18 }}
            />
            <YAxis
              width={84}
              tickMargin={10}
              label={{
                value: 'Percent of onions exceeding threshold',
                angle: -90,
                position: 'left',
                offset: 22,
                fontSize: 20,
                style: { textAnchor: 'middle' },
              }}
              tick={{ fontSize: 18 }}
              tickFormatter={formatAxisPct}
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              allowDataOverflow
            />
            <Tooltip
              formatter={(v, name) => [formatTooltipPct(Number(v)), name]}
              itemSorter={(item) => thresholdItemOrder(item.dataKey)}
              contentStyle={{ fontSize: 16 }}
            />
            <Legend
              verticalAlign="top"
              content={
                <ChartLegend
                  items={THRESHOLD_KEYS.map((key, i) => ({ label: THRESHOLD_LABELS[i], color: THRESHOLD_COLORS[key] }))}
                />
              }
            />
            {THRESHOLD_KEYS.map((key, i) => (
              <Bar key={key} dataKey={key} name={THRESHOLD_LABELS[i]} fill={THRESHOLD_COLORS[key]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

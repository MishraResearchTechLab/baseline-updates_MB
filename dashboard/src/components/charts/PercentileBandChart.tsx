/**
 * PercentileBandChart
 *
 * Draws a 365-day median line with a shaded band between the 25th and 75th
 * percentiles. Input arrays are daily CFU values (day 1 = July 1), for example
 * `daily.p25`, `daily.p50` and `daily.p75` from a scenario JSON.
 *
 * Every value goes through log10p1, which is log10(max(n, 0) + 1), so a day
 * with zero CFU plots at 0 instead of negative infinity.
 *
 * Not mounted by any page. It is kept for a future "uncertainty band" view.
 * The pages currently draw medians only, with YearRoundLineChart.
 */
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardSubtitle, CardTitle } from '@/components/ui/Card';
import { MONTH_LABELS, MONTH_TICKS } from '@/constants';
import { log10p1 } from '@/lib/utils';

interface PercentileBandChartProps {
  /** 25th percentile, 365 daily CFU values. */
  p25: number[];
  /** Median, 365 daily CFU values. */
  p50: number[];
  /** 75th percentile, 365 daily CFU values. */
  p75: number[];
  /** Line color. The band uses the same color at 15% opacity. */
  color: string;
  title: string;
  subtitle?: string;
  /** Chart height in pixels. Default 260. */
  height?: number;
}

/** Median line with a shaded 25th to 75th percentile band, over the 365-day July-start year. */
export function PercentileBandChart({ p25, p50, p75, color, title, subtitle, height = 260 }: PercentileBandChartProps) {
  // `band` is the band height (p75 minus p25) on the log scale. Recharts stacks
  // it on top of an invisible p25 area, so the shaded strip floats between p25
  // and p75. Math.max keeps the height from going negative if p75 < p25.
  const chartData = Array.from({ length: 365 }, (_, i) => ({
    day: i + 1,
    p25: log10p1(p25[i] ?? 0),
    band: Math.max(0, log10p1(p75[i] ?? 0) - log10p1(p25[i] ?? 0)),
    median: log10p1(p50[i] ?? 0),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 20, bottom: 30, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
            <XAxis
              dataKey="day"
              ticks={MONTH_TICKS}
              tickFormatter={(v: number) => MONTH_LABELS[MONTH_TICKS.indexOf(v)] ?? ''}
              tick={{ fontSize: 15 }}
            />
            <YAxis
              label={{ value: 'log\u2081\u2080(CFU + 1)', angle: -90, position: 'insideLeft', fontSize: 15 }}
              tick={{ fontSize: 15 }}
            />
            <Tooltip labelFormatter={(d) => `Day ${d}`} formatter={(v) => Number(v).toFixed(2)} />
            {/* Invisible base (p25) stacked under the visible band (p75 minus p25) gives a floating IQR ribbon. */}
            <Area type="monotone" dataKey="p25" stackId="band" stroke="none" fill="transparent" />
            <Area type="monotone" dataKey="band" stackId="band" stroke="none" fill={color} fillOpacity={0.15} name="P25-P75" />
            <Line type="monotone" dataKey="median" stroke={color} strokeWidth={2} dot={false} name="Median" />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

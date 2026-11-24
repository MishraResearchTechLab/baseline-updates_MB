/**
 * YearRoundLineChart
 *
 * Line chart of soil E. coli over the 365-day model year (day 1 = July 1,
 * day 365 = June 30). One or more lines can be drawn on the same axes, which
 * is how the comparison pages overlay scenarios.
 *
 * Data: each line's `data` is 365 daily CFU/g values, usually `daily.p50`
 * (median soil CFU) from a scenario or sweep JSON. Values are plotted as
 * log10p1(n) = log10(max(n, 0) + 1). A value of 0 plots at 0 and 9 plots at 1.
 * Missing days are treated as 0.
 *
 * X axis ticks sit at MONTH_TICKS (day 15, 46, 77, ...) with labels from
 * MONTH_LABELS, so each label falls mid-month.
 *
 * Gotcha: each line's `label` doubles as its Recharts dataKey and React key.
 * Two lines with the same label overwrite each other, so callers must make
 * labels unique.
 *
 * Used by: BaselinePage, SensitivityPage, ComparisonPage, ScenarioComparisonPage.
 */
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardSubtitle, CardTitle } from '@/components/ui/Card';
import { MONTH_LABELS, MONTH_TICKS } from '@/constants';
import { log10p1 } from '@/lib/utils';

/** One series on the chart. */
export interface ChartLine {
  /** 365 daily CFU/g values, day 1 = July 1. Raw counts, not log values. */
  data: number[];
  color: string;
  /** Legend text. Also the dataKey, so it must be unique within one chart. */
  label: string;
  /** Thicker stroke (2.5px instead of 1.5px). */
  bold?: boolean;
  /** Dashed stroke. SensitivityPage uses it for the 100% reference line. */
  dashed?: boolean;
}

interface YearRoundLineChartProps {
  lines: ChartLine[];
  title: string;
  subtitle?: string;
  /** Chart height in pixels. Default 300. */
  height?: number;
}

/**
 * Custom rotated Y axis label: "E. coli (log10 CFU/g) in the soil", with
 * "E. coli" in italics and "10" as a subscript. Recharts' plain string label
 * cannot mix styles, so this draws its own SVG <text>.
 */
function SoilYAxisLabel(props: {
  viewBox?: Partial<{ x: number; y: number; width: number; height: number }> | unknown;
}) {
  const viewBox = props.viewBox as
    | Partial<{ x: number; y: number; width: number; height: number }>
    | undefined;
  const x = (viewBox?.x ?? 0) + 16;
  const y = (viewBox?.y ?? 0) + (viewBox?.height ?? 0) / 2;
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill="#4a4a4a"
      fontSize={16}
      transform={`rotate(-90, ${x}, ${y})`}
    >
      <tspan fontStyle="italic">E. coli</tspan>
      <tspan>(log</tspan>
      <tspan dy="5" fontSize="11">10</tspan>
      <tspan dy="-5">CFU/g) in the soil</tspan>
    </text>
  );
}

export function YearRoundLineChart({ lines, title, subtitle, height = 300 }: YearRoundLineChartProps) {
  // Recharts wants one object per X value: { day, [label1]: y1, [label2]: y2, ... }.
  // Each line's raw CFU is converted to log10(CFU + 1) here.
  const chartData = Array.from({ length: 365 }, (_, i) => {
    const point: Record<string, number> = { day: i + 1 };
    lines.forEach((line) => {
      point[line.label] = log10p1(line.data[i] ?? 0);
    });
    return point;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={chartData} margin={{ top: 12, right: 20, bottom: 42, left: 28 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
            <XAxis
              dataKey="day"
              ticks={MONTH_TICKS}
              tickFormatter={(v: number) => MONTH_LABELS[MONTH_TICKS.indexOf(v)] ?? ''}
              label={{ value: 'Month', position: 'insideBottom', offset: -26, fontSize: 20 }}
              tick={{ fontSize: 18 }}
            />
            <YAxis
              width={78}
              tickMargin={10}
              label={{ content: SoilYAxisLabel }}
              tick={{ fontSize: 18 }}
            />
            <Tooltip
              labelFormatter={(d) => `Day ${d}`}
              formatter={(v) => Number(v).toFixed(2)}
              contentStyle={{ fontSize: 16 }}
            />
            <Legend verticalAlign="top" wrapperStyle={{ fontSize: 18 }} />
            {lines.map((line) => (
              <Line
                key={line.label}
                type="monotone"
                dataKey={line.label}
                stroke={line.color}
                dot={false}
                strokeWidth={line.bold ? 2.5 : 1.5}
                strokeDasharray={line.dashed ? '6 4' : undefined}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

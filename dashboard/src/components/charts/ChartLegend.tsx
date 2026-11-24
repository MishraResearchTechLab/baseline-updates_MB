/**
 * ChartLegend
 *
 * Renders a row of colored squares with labels, in the exact order of the
 * `items` array. HarvestBarChart passes it to Recharts as
 * `<Legend content={<ChartLegend items={...} />} />`.
 *
 * Why it exists: Recharts builds its default legend from its own payload, and
 * that order does not always match the order the <Bar> elements are declared
 * in. The harvest chart needs "> 1, > 5, > 10, > 20 CFU" left to right, so the
 * legend is drawn by hand from THRESHOLD_KEYS instead.
 *
 * Used by: components/charts/HarvestBarChart.tsx only.
 */

/** One legend entry. `label` is also the React key, so labels must be unique. */
interface LegendItem {
  label: string;
  /** Any CSS color. Shown as the square swatch. */
  color: string;
}

/** Fixed-order legend. Items render left to right, wrapping on narrow screens. */
export function ChartLegend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="mb-1 flex flex-wrap justify-center gap-4 text-lg">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: item.color }} />
          <span className="text-uga-dark-gray">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

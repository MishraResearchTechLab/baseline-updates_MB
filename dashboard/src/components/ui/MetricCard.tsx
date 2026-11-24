/**
 * MetricCard
 *
 * One KPI tile: an uppercase label, a large value with an optional unit, an
 * optional "+x.x% vs. baseline" line, and an optional explanation line.
 * BaselinePage uses two of these for the harvest KPIs (median onion-surface
 * CFU per onion, and percent of onions at or above 10 CFU).
 *
 * The caller formats `value` as a string (e.g. `toFixed(3)`); this component
 * does no number formatting of its own except for `changePct`.
 * `label` and `subtext` get "E. coli" italicized automatically.
 *
 * Used by: BaselinePage, SensitivityPage, ComparisonPage, ScenarioComparisonPage.
 */
import { withItalicEColi } from '@/lib/eColi';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  label: string;
  /** Already formatted number, shown large. */
  value: string;
  /** Small text after the value, e.g. "CFU/onion" or "%". */
  unit?: string;
  /** One line of explanation under the value. */
  subtext?: string;
  /**
   * Percent change versus baseline. Positive is drawn red (more contamination,
   * worse), zero or negative green. Omit it to hide the line.
   */
  changePct?: number;
  className?: string;
}

export function MetricCard({ label, value, unit, subtext, changePct, className }: MetricCardProps) {
  return (
    <div
      className={cn(
        'rounded-md border border-uga-card-border bg-white p-4 shadow-sm border-l-4 border-l-uga-red',
        className,
      )}
    >
      <p className="text-base font-semibold uppercase tracking-wide text-uga-dark-gray">{withItalicEColi(label)}</p>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-3xl font-bold text-uga-black">{value}</span>
        {unit && <span className="text-lg text-uga-dark-gray">{unit}</span>}
      </div>
      {typeof changePct === 'number' && (
        <p className={cn('mt-1 text-base font-medium', changePct > 0 ? 'text-uga-danger' : 'text-uga-success')}>
          {changePct > 0 ? '+' : ''}
          {changePct.toFixed(1)}% vs. baseline
        </p>
      )}
      {subtext && <p className="mt-1 text-base text-uga-dark-gray">{withItalicEColi(subtext)}</p>}
    </div>
  );
}

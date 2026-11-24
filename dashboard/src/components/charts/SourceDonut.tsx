/**
 * SourceDonut
 *
 * Shows how harvest onion-surface E. coli splits between sources: irrigation
 * water, wildlife, and (optionally) prior-season carryover in the soil.
 *
 * Despite the name, this is a horizontal stacked bar, not a donut or pie. Each
 * segment is a <div> whose style.flexGrow equals its percentage, so widths are
 * proportional. Below the bar, each segment's percent, name and a one-line
 * description are printed.
 *
 * Data: BaselinePage passes `sourceContribution.irrigationPct`, `.wildlifePct`
 * and `.carryoverPct` from the selected scenario JSON.
 *
 * Rules worth knowing:
 * - Carryover is shown only when `carryoverPct` is defined and at least 0.5.
 * - Any segment with a value of 0 or less is dropped.
 * - Each segment has a 4px minimum width so a tiny share is still visible.
 * - The percentages are drawn as given. Nothing rescales them to sum to 100.
 *
 * Used by: pages/BaselinePage.tsx only.
 */
import { Card, CardContent, CardHeader, CardSubtitle, CardTitle } from '@/components/ui/Card';
import { withItalicEColi } from '@/lib/eColi';
import { cn } from '@/lib/utils';

interface SourceDonutProps {
  /** Percent of harvest onion-surface CFU traced to irrigation-tagged soil. */
  irrigationPct: number;
  /** Percent traced to wildlife-tagged soil. */
  wildlifePct: number;
  /** Percent from prior-season soil. Hidden when undefined or under 0.5. */
  carryoverPct?: number;
  /** Display name for the irrigation segment. Default "Irrigation water". */
  irrigationLabel?: string;
  /** Display name for the wildlife segment. Default "Wildlife". */
  wildlifeLabel?: string;
  /** Optional card title. The header is omitted when both title and subtitle are missing. */
  title?: string;
  subtitle?: string;
}

// Fixed source colors. They are not in constants/index.ts.
const IRRIGATION_COLOR = '#1E88E5';
const WILDLIFE_COLOR = '#43A047';
const CARRYOVER_COLOR = '#6D4C41';

/** One slice of the stacked bar plus the text printed under it. */
interface Segment {
  name: string;
  value: number;
  color: string;
  detail: string;
}

export function SourceDonut({
  irrigationPct,
  wildlifePct,
  carryoverPct,
  irrigationLabel = 'Irrigation water',
  wildlifeLabel = 'Wildlife',
  title,
  subtitle,
  className,
}: SourceDonutProps & { className?: string }) {
  // Carryover under 0.5% is treated as noise and left off the bar.
  const showCarryover = carryoverPct !== undefined && carryoverPct >= 0.5;
  const segments: Segment[] = [
    {
      name: irrigationLabel,
      value: irrigationPct,
      color: IRRIGATION_COLOR,
      detail: 'Estimated share of harvest onion-surface E. coli originating from irrigation water',
    },
    {
      name: wildlifeLabel,
      value: wildlifePct,
      color: WILDLIFE_COLOR,
      detail: 'Estimated share of harvest onion-surface E. coli originating from wildlife',
    },
    ...(showCarryover
      ? [
          {
            name: 'Prior-season carryover',
            value: carryoverPct,
            color: CARRYOVER_COLOR,
            detail: 'Legacy soil CFU from prior season',
          },
        ]
      : []),
  ].filter((segment) => segment.value > 0);

  // Text version of the bar for screen readers (used as aria-label below).
  const summary = segments.map((segment) => `${segment.value.toFixed(1)}% ${segment.name}`).join(', ');

  return (
    <Card className={cn('h-full', className)}>
      {(title || subtitle) && (
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
        </CardHeader>
      )}
      <CardContent>
        <div
          className="flex h-8 w-full overflow-hidden rounded-sm"
          role="img"
          aria-label={summary}
        >
          {segments.map((segment) => (
            <div
              key={segment.name}
              title={`${segment.name}: ${segment.value.toFixed(1)}%`}
              className="h-full"
              style={{
                flexGrow: segment.value,
                flexBasis: 0,
                minWidth: 4,
                backgroundColor: segment.color,
              }}
            />
          ))}
        </div>
        <div className="mt-3 flex justify-between gap-3">
          {segments.map((segment, index) => {
            // First label hugs the left edge, last hugs the right, any middle one is centered.
            const align =
              segments.length === 1
                ? 'text-left'
                : index === 0
                  ? 'text-left'
                  : index === segments.length - 1
                    ? 'text-right'
                    : 'text-center';
            return (
              <div key={segment.name} className={align}>
                <p className="text-2xl font-bold leading-none" style={{ color: segment.color }}>
                  {segment.value.toFixed(1)}%
                </p>
                <p className="mt-1 text-base text-uga-dark-gray">{segment.name}</p>
                <p className="mt-1 max-w-56 text-base leading-snug text-uga-dark-gray">{withItalicEColi(segment.detail)}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

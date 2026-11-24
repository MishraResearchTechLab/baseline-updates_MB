/**
 * ScenarioChartShell
 *
 * A titled Card that shows its children, or a dashed placeholder box reading
 * "Scenario results will appear here after simulation." when no children are
 * passed. It was meant for chart slots whose JSON had not been exported yet.
 *
 * Not mounted by any page. Pages now show their own "not available" messages.
 */
import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardSubtitle, CardTitle } from '@/components/ui/Card';

/** Placeholder text, exported so other code can reuse the same wording. */
export const SCENARIO_RESULTS_PLACEHOLDER = 'Scenario results will appear here after simulation.';

interface ScenarioChartShellProps {
  title: string;
  subtitle?: string;
  /** Placeholder height in pixels. Default 300. Ignored when children are given. */
  height?: number;
  /** The chart. Leave out (or pass undefined/null) to show the placeholder. */
  children?: ReactNode;
}

/** Card shell for charts. Renders a placeholder when no children are provided. */
export function ScenarioChartShell({ title, subtitle, height = 300, children }: ScenarioChartShellProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
      </CardHeader>
      <CardContent>
        {children ?? (
          <div
            className="flex items-center justify-center rounded-sm border border-dashed border-uga-mid-gray bg-uga-light-gray/50 px-4 text-center text-lg text-uga-dark-gray"
            style={{ height }}
          >
            {SCENARIO_RESULTS_PLACEHOLDER}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

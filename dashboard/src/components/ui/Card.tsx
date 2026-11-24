/**
 * Card, CardHeader, CardTitle, CardSubtitle, CardContent
 *
 * The white bordered box used for almost every panel and chart in the app.
 * Typical use:
 *
 *   <Card>
 *     <CardHeader>
 *       <CardTitle>Title</CardTitle>
 *       <CardSubtitle>Optional subtitle</CardSubtitle>
 *     </CardHeader>
 *     <CardContent>...</CardContent>
 *   </Card>
 *
 * Each part accepts normal <div>, <h3> or <p> attributes. A `className` you
 * pass is merged with `cn()`, so it can override the default padding or color.
 *
 * E. coli formatting: CardTitle and CardSubtitle italicize "E. coli" when
 * their child is a plain string. If you pass JSX, it is rendered as is, so
 * wrap the text with withItalicEColi yourself.
 *
 * Used by: all chart components, FarmCharacteristics, ScenarioChartShell, and
 * the Introduction, Sensitivity, Comparison, ScenarioComparison and
 * AwaitingData pages.
 */
import type { HTMLAttributes, ReactNode } from 'react';
import { withItalicEColi } from '@/lib/eColi';
import { cn } from '@/lib/utils';

/** Italicize "E. coli" in a plain string child. Non-string children pass through unchanged. */
function italicizeText(children: ReactNode): ReactNode {
  return typeof children === 'string' ? withItalicEColi(children) : children;
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-md border border-uga-card-border bg-white shadow-sm', className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-4 pt-4', className)} {...props} />;
}

export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-lg font-semibold text-uga-black', className)} {...props}>
      {italicizeText(children)}
    </h3>
  );
}

export function CardSubtitle({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('mt-0.5 text-base text-uga-dark-gray', className)} {...props}>
      {italicizeText(children)}
    </p>
  );
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...props} />;
}

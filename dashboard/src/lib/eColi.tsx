/**
 * withItalicEColi(text) splits a string on "E. coli" and wraps each occurrence in <em>,
 * so the species name is italic wherever it appears.
 *
 * The match is exact and case-sensitive: "e. coli" and "E.coli" are left alone. A
 * string without the name is returned unchanged.
 *
 * Used by Header, Card (CardTitle and CardSubtitle when given a plain string),
 * MetricCard, SourceDonut, IntroductionPage, and ScenarioComparisonPage.
 */
import type { ReactNode } from 'react';

const E_COLI = 'E. coli';

/** Italicize the species name wherever it appears in a text string. */
export function withItalicEColi(text: string): ReactNode {
  const parts = text.split(E_COLI);
  if (parts.length === 1) return text;
  return parts.flatMap((part, index) => {
    const nodes: ReactNode[] = [];
    if (part) nodes.push(part);
    if (index < parts.length - 1) {
      nodes.push(
        // normal-case cancels an `uppercase` class on a parent label.
        <em key={`ecoli-${index}`} className="italic normal-case">
          {E_COLI}
        </em>,
      );
    }
    return nodes;
  });
}

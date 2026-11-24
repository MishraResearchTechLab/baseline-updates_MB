/**
 * Small helpers shared by components.
 *
 * cn: joins class names (clsx) and resolves conflicting Tailwind classes
 *   (tailwind-merge). When two classes set the same property (two paddings, say), the later one wins.
 *   Most components use it.
 * log10p1: log10(max(n, 0) + 1), the y-axis transform for soil CFU in
 *   YearRoundLineChart and PercentileBandChart. The +1 keeps 0 CFU at 0 instead of
 *   -Infinity.
 * formatNumber, formatCompact, formatPct: en-US number formatting. No file imports
 *   them right now.
 */
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number, decimals = 0): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
}

export function formatCompact(n: number): string {
  if (Math.abs(n) >= 1000) {
    return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function formatPct(n: number, decimals = 1): string {
  // The ternary returns '' either way; negative values keep the '-' from toFixed.
  return `${n >= 0 ? '' : ''}${n.toFixed(decimals)}%`;
}

export function log10p1(n: number): number {
  return Math.log10(Math.max(0, n) + 1);
}

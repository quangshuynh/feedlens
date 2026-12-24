import type { Project } from '@/core/types';

export const viewportOf = ({ view }: Project) =>
  view.device === 'desktop' ? view.desktopWidth : view.mobileWidth;

/** Wide cards, such as search results, read better underneath each other. */
export function comparisonColumns(cardSize: number, count: number): number {
  if (cardSize > 700) return 1;
  return Math.min(count, count === 4 ? 2 : 3);
}

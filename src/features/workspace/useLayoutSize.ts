import { useSyncExternalStore } from 'react';

/**
 * wide: both side panels fit beside the stage.
 * medium: one panel fits, the feed opens as a drawer.
 * tall: a tablet held upright. The details move below the stage, which keeps the full width.
 * narrow: one thing at a time, with tabs at the bottom.
 */
export type LayoutSize = 'wide' | 'medium' | 'tall' | 'narrow';

const narrow = window.matchMedia('(max-width: 759px)');
const wide = window.matchMedia('(min-width: 1180px)');
const upright = window.matchMedia('(orientation: portrait)');
const queries = [narrow, wide, upright];

function subscribe(onChange: () => void): () => void {
  for (const query of queries) query.addEventListener('change', onChange);
  return () => {
    for (const query of queries) query.removeEventListener('change', onChange);
  };
}

function read(): LayoutSize {
  if (narrow.matches) return 'narrow';
  if (wide.matches) return 'wide';
  return upright.matches ? 'tall' : 'medium';
}

export function useLayoutSize(): LayoutSize {
  return useSyncExternalStore(subscribe, read);
}

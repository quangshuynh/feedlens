import { useSyncExternalStore } from 'react';

/**
 * wide: both side panels fit beside the stage.
 * medium: one panel fits, the feed opens as a drawer.
 * narrow: one thing at a time, with tabs at the bottom.
 */
export type LayoutSize = 'wide' | 'medium' | 'narrow';

const narrow = window.matchMedia('(max-width: 759px)');
const wide = window.matchMedia('(min-width: 1180px)');

function subscribe(onChange: () => void): () => void {
  narrow.addEventListener('change', onChange);
  wide.addEventListener('change', onChange);
  return () => {
    narrow.removeEventListener('change', onChange);
    wide.removeEventListener('change', onChange);
  };
}

const read = (): LayoutSize => (narrow.matches ? 'narrow' : wide.matches ? 'wide' : 'medium');

export function useLayoutSize(): LayoutSize {
  return useSyncExternalStore(subscribe, read);
}

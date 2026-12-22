import type { LensMode, LensSettings } from '@/media/lens';

export const LENSES: readonly { mode: LensMode; label: string; detail: string }[] = [
  { mode: 'none', label: 'No lens', detail: 'Colours as they are' },
  { mode: 'grayscale', label: 'Grayscale', detail: 'Does it still read without colour?' },
  { mode: 'values', label: 'Five tones', detail: 'Shows whether the subject separates' },
  { mode: 'twotone', label: 'Two tones', detail: 'The strongest shapes, nothing else' },
  { mode: 'protanopia', label: 'Protanopia', detail: 'No red cones' },
  { mode: 'deuteranopia', label: 'Deuteranopia', detail: 'No green cones, the most common' },
  { mode: 'tritanopia', label: 'Tritanopia', detail: 'No blue cones' },
];

/** The SVG filter that `LensFilter` draws. */
export const FILTER_ID = 'feedlens-lens';

/** The CSS that shows a preview through the current lens. */
export function lensFilter({ mode, blur }: LensSettings): string | undefined {
  const parts = [blur > 0 && `blur(${blur}px)`, mode !== 'none' && `url(#${FILTER_ID})`];
  return parts.filter(Boolean).join(' ') || undefined;
}

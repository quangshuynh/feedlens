import { lensMatrix, toFilterMatrix, VALUE_STEPS, type LensSettings } from '@/media/lens';
import { useLens } from '@/state/lens';
import { FILTER_ID } from './lenses';

const stepTable = Array.from({ length: VALUE_STEPS }, (_, step) => step / (VALUE_STEPS - 1)).join(
  ' ',
);

function Tones({ mode, threshold }: Pick<LensSettings, 'mode' | 'threshold'>) {
  if (mode !== 'values' && mode !== 'twotone') return null;
  // Tones are split by how light they look, so this step works on encoded values.
  const transfer =
    mode === 'values'
      ? { type: 'discrete' as const, tableValues: stepTable }
      : { type: 'linear' as const, slope: 255, intercept: 0.5 - 255 * threshold };
  return (
    <feComponentTransfer colorInterpolationFilters="sRGB">
      <feFuncR {...transfer} />
      <feFuncG {...transfer} />
      <feFuncB {...transfer} />
    </feComponentTransfer>
  );
}

/** Defines the filter that `lensFilter` points at. Rendered once, near the root. */
export function LensFilter() {
  const { mode, threshold } = useLens();
  const matrix = lensMatrix(mode);
  if (!matrix) return null;
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id={FILTER_ID} x="0" y="0" width="100%" height="100%">
        <feColorMatrix
          type="matrix"
          values={toFilterMatrix(matrix)}
          colorInterpolationFilters="linearRGB"
        />
        <Tones mode={mode} threshold={threshold} />
      </filter>
    </svg>
  );
}

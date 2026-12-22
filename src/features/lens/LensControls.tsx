import { RadioGroup } from 'radix-ui';
import { isLensActive, MAX_BLUR, type LensMode } from '@/media/lens';
import { clearLens, setLens, useLens } from '@/state/lens';
import { Button } from '@/ui/Button';
import { Slider } from '@/ui/Slider';
import { setSession } from '../workspace/session';
import s from './LensControls.module.css';
import { LENSES } from './lenses';

/** The same controls serve the preview toolbar and the comparison lab. */
export function LensControls() {
  const lens = useLens();
  return (
    <div className={s.controls}>
      <RadioGroup.Root
        className={s.list}
        aria-label="Lens"
        value={lens.mode}
        onValueChange={(mode) => setLens({ mode: mode as LensMode })}
      >
        {LENSES.map(({ mode, label, detail }) => (
          <RadioGroup.Item key={mode} value={mode} className={s.option}>
            <span className={s.swatch} data-lens={mode} />
            <span>
              {label}
              <span className={s.detail}>{detail}</span>
            </span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      {lens.mode === 'twotone' && (
        <Slider
          label="Split between black and white"
          value={lens.threshold}
          min={0.1}
          max={0.9}
          step={0.01}
          format={(value) => `${Math.round(value * 100)}%`}
          onChange={(threshold) => setLens({ threshold })}
        />
      )}
      <Slider
        label="Blur"
        value={lens.blur}
        min={0}
        max={MAX_BLUR}
        step={0.5}
        format={(value) => (value === 0 ? 'Off' : `${value} px`)}
        onChange={(blur) => setLens({ blur })}
      />
      <div className={s.actions}>
        <Button size="small" onClick={() => setSession({ contrastOpen: true })}>
          Measure contrast
        </Button>
        <Button size="small" variant="ghost" disabled={!isLensActive(lens)} onClick={clearLens}>
          Remove lens
        </Button>
      </div>
    </div>
  );
}

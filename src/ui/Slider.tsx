import { Slider as Radix } from 'radix-ui';
import { useId } from 'react';
import s from './Slider.module.css';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** The value as people read it, such as "40%". */
  format: (value: number) => string;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, step, format, onChange }: SliderProps) {
  const labelId = useId();
  return (
    <div className={s.field}>
      <div className={s.head}>
        <span id={labelId}>{label}</span>
        <output className={s.value}>{format(value)}</output>
      </div>
      <Radix.Root
        className={s.root}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([next]) => next !== undefined && onChange(next)}
      >
        <Radix.Track className={s.track}>
          <Radix.Range className={s.range} />
        </Radix.Track>
        <Radix.Thumb className={s.thumb} aria-labelledby={labelId} aria-valuetext={format(value)} />
      </Radix.Root>
    </div>
  );
}

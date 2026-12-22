import { Switch as Radix } from 'radix-ui';
import { useId } from 'react';
import s from './Switch.module.css';

interface SwitchProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Switch({ label, hint, checked, onChange }: SwitchProps) {
  const id = useId();
  return (
    <div className={s.row}>
      <label htmlFor={id} className={s.label}>
        {label}
        {hint && <span className={s.hint}>{hint}</span>}
      </label>
      <Radix.Root id={id} className={s.root} checked={checked} onCheckedChange={onChange}>
        <Radix.Thumb className={s.thumb} />
      </Radix.Root>
    </div>
  );
}

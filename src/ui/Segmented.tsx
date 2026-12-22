import { RadioGroup } from 'radix-ui';
import type { ReactNode } from 'react';
import { cx } from './cx';
import s from './Segmented.module.css';
import { Tooltip } from './Tooltip';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  /** Shows only icons, with the labels in tooltips. */
  compact?: boolean;
  shortcut?: string;
  /** Stretches the options over the full width. */
  fill?: boolean;
  className?: string;
}

/** A choice between a few options that are all worth seeing at once. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  compact = false,
  shortcut,
  fill = false,
  className,
}: SegmentedProps<T>) {
  return (
    <RadioGroup.Root
      aria-label={label}
      orientation="horizontal"
      className={cx(s.group, fill && s.fill, className)}
      value={value}
      onValueChange={(next) => onChange(next as T)}
    >
      {options.map((option) => {
        const item = (
          <RadioGroup.Item
            key={option.value}
            value={option.value}
            className={cx(s.item, compact && s.compact)}
            aria-label={compact ? option.label : undefined}
          >
            {option.icon}
            {!compact && option.label}
          </RadioGroup.Item>
        );
        return compact ? (
          <Tooltip key={option.value} label={option.label} shortcut={shortcut}>
            {item}
          </Tooltip>
        ) : (
          item
        );
      })}
    </RadioGroup.Root>
  );
}

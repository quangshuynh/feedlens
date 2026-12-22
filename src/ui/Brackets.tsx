import type { CSSProperties } from 'react';
import { cx } from './cx';
import s from './Brackets.module.css';

interface BracketsProps {
  /** Distance from the edge of the thing being framed. */
  gap?: number;
  /** Length of each arm. */
  arm?: number;
  weight?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * The viewfinder corners from the logo. They mean "yours" in a feed and "selected" in a list,
 * and nothing else.
 */
export function Brackets({ gap = 4, arm = 12, weight = 2, className, style }: BracketsProps) {
  const variables = {
    '--gap': `${-gap}px`,
    '--arm': `${arm}px`,
    '--weight': `${weight}px`,
  } as CSSProperties;
  return (
    <span className={cx(s.brackets, className)} style={{ ...variables, ...style }} aria-hidden />
  );
}

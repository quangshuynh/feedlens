import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import s from './Resizer.module.css';

interface ResizerProps {
  label: string;
  width: number;
  min: number;
  max: number;
  /** The side of the panel the handle sits on. */
  edge: 'left' | 'right';
  onResize: (width: number) => void;
  onReset: () => void;
}

/** Drag, use the arrow keys, or double-click to go back to the default width. */
export function Resizer({ label, width, min, max, edge, onResize, onReset }: ResizerProps) {
  const start = useRef<{ x: number; width: number } | null>(null);
  const direction = edge === 'right' ? 1 : -1;
  const resize = (next: number) => onResize(Math.round(Math.min(max, Math.max(min, next))));

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, width };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (start.current) {
      resize(start.current.width + (event.clientX - start.current.x) * direction);
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 48 : 16;
    if (event.key === 'ArrowLeft') resize(width - step * direction);
    else if (event.key === 'ArrowRight') resize(width + step * direction);
    else if (event.key === 'Home') resize(min);
    else if (event.key === 'End') resize(max);
    else return;
    event.preventDefault();
  };

  return (
    // A focusable separator is the ARIA pattern for a splitter between two panes.
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
      tabIndex={0}
      className={s.resizer}
      data-edge={edge}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
    />
  );
}

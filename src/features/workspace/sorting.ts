import { MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { useSortable } from '@dnd-kit/sortable';
import type { CSSProperties } from 'react';

/**
 * Lists are dragged with a mouse, or with a long press on a touch screen so scrolling still works.
 * Keyboards use Alt with the arrow keys, and every list also offers the same moves in a menu.
 */
export function useSortSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );
}

type Sortable = Pick<ReturnType<typeof useSortable>, 'transform' | 'transition' | 'isDragging'>;

/** Moves an item along the list only, so it never drifts sideways out of its panel. */
export function sortStyle(
  { transform, transition, isDragging }: Sortable,
  axis: 'x' | 'y',
): CSSProperties {
  const distance = transform?.[axis] ?? 0;
  return {
    transform: transform ? `translate${axis.toUpperCase()}(${distance}px)` : undefined,
    transition,
    zIndex: isDragging ? 1 : undefined,
  };
}

/** The distance asked for with Alt and an arrow key, or 0 for any other key. */
export function keyboardMove(
  event: { altKey: boolean; key: string },
  back: 'ArrowUp' | 'ArrowLeft',
  forward: 'ArrowDown' | 'ArrowRight',
): -1 | 0 | 1 {
  if (!event.altKey) return 0;
  if (event.key === back) return -1;
  return event.key === forward ? 1 : 0;
}

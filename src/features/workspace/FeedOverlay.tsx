import { useLayoutEffect, useRef, useState } from 'react';
import { OWN_VIDEO } from '@/state/studio';
import { Brackets } from '@/ui/Brackets';
import s from './FeedOverlay.module.css';

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Distance from the top of the page to the bottom of the thumbnail. */
  thumbnailBottom: number;
}

interface FeedOverlayProps {
  /** How much the page is scaled, so lines keep the same weight at every zoom level. */
  scale: number;
  showMarker: boolean;
  /** A surrounding video whose details are open. */
  selectedId: string;
  onMeasure?: (box: Box | null) => void;
}

function measure(layer: HTMLElement, id: string): Box | null {
  const host = layer.offsetParent as HTMLElement | null;
  const target = host?.querySelector(`[data-feed-id="${CSS.escape(id)}"]`);
  if (!host || !target) return null;
  const outer = host.getBoundingClientRect();
  const inner = target.getBoundingClientRect();
  const thumbnail = target.querySelector('[data-yt-thumb]')?.getBoundingClientRect();
  const ratio = outer.width / host.offsetWidth || 1;
  return {
    left: (inner.left - outer.left) / ratio,
    top: (inner.top - outer.top) / ratio,
    width: inner.width / ratio,
    height: inner.height / ratio,
    thumbnailBottom: ((thumbnail?.bottom ?? inner.bottom) - outer.top) / ratio,
  };
}

/** Distance between a card and its brackets, in screen pixels. */
const GAP = 8;

const same = (a: Box | null, b: Box | null) =>
  a === b ||
  (a !== null && b !== null && (Object.keys(a) as (keyof Box)[]).every((key) => a[key] === b[key]));

/**
 * Marks videos on top of the simulated page without touching the page itself. The brackets are
 * placed from the measured position of the creator's card, whatever surface it is on.
 */
export function FeedOverlay({ scale, showMarker, selectedId, onMeasure }: FeedOverlayProps) {
  const layer = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<Box | null>(null);
  const [selected, setSelected] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const element = layer.current;
    const host = element?.offsetParent;
    if (!element || !host) return;
    const update = () => {
      const nextOwn = measure(element, OWN_VIDEO);
      const nextSelected = selectedId === OWN_VIDEO ? null : measure(element, selectedId);
      setOwn((old) => (same(old, nextOwn) ? old : nextOwn));
      setSelected((old) => (same(old, nextSelected) ? old : nextSelected));
    };
    update();
    // Fonts, images and edits all move cards around.
    const resize = new ResizeObserver(update);
    resize.observe(host);
    const mutation = new MutationObserver(update);
    mutation.observe(host, { childList: true, subtree: true, characterData: true });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  });

  useLayoutEffect(() => onMeasure?.(own), [own, onMeasure]);

  const place = ({ left, top, width, height }: Box) => ({
    width,
    height,
    transform: `translate(${left}px, ${top}px)`,
  });

  return (
    <div ref={layer} className={s.layer} aria-hidden="true" data-feed-overlay>
      {selected && (
        <span
          className={s.selected}
          style={{ ...place(selected), outlineWidth: 2 / scale, outlineOffset: 5 / scale }}
        />
      )}
      {own && showMarker && (
        <span className={s.own} style={place(own)} data-own-marker>
          <Brackets
            // Phone cards touch both edges of the screen, so their brackets sit just inside.
            gap={(own.left * scale < GAP ? -GAP / 2 : GAP) / scale}
            arm={18 / scale}
            weight={2.5 / scale}
            className={s.brackets}
          />
        </span>
      )}
    </div>
  );
}

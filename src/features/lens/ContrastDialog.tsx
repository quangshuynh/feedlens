import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Project } from '@/core/types';
import { averageColor, contrastRatio, type Rgb } from '@/media/lens';
import { useImageUrl } from '@/state/images';
import { Dialog } from '@/ui/Dialog';
import { Segmented } from '@/ui/Segmented';
import { setSession, useSession } from '../workspace/session';
import s from './ContrastDialog.module.css';
import { usePixels } from './usePixels';

/** A place on the thumbnail, from 0 to 1 in both directions. */
interface Point {
  x: number;
  y: number;
}

const START: readonly [Point, Point] = [
  { x: 0.3, y: 0.5 },
  { x: 0.7, y: 0.5 },
];

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const toHex = (color: Rgb) =>
  `#${color.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`.toUpperCase();

/** What a ratio means for something seen at the size of a thumbnail. */
function meaningOf(ratio: number): string {
  if (ratio >= 7) return 'Strong. Even small text in these colors is easy to read.';
  if (ratio >= 4.5) return 'Clear. Small text in these colors can be read.';
  if (ratio >= 3) return 'Enough for large text. Small text gets hard to read.';
  return 'Weak. Text or shapes in these colors blend into each other.';
}

interface HandleProps {
  number: number;
  point: Point;
  color: Rgb;
  onMove: (point: Point) => void;
}

const STEPS: Partial<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function Handle({ number, point, color, onMove }: HandleProps) {
  const drag = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const area = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!area) return;
    onMove({
      x: clamp((event.clientX - area.left) / area.width),
      y: clamp((event.clientY - area.top) / area.height),
    });
  };
  const nudge = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const distance = event.shiftKey ? 0.1 : 0.01;
    onMove({
      x: clamp(point.x + step[0] * distance),
      y: clamp(point.y + step[1] * distance),
    });
  };
  return (
    <button
      type="button"
      className={s.handle}
      style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
      aria-roledescription="movable point"
      aria-label={`Point ${number}, ${toHex(color)}, ${Math.round(point.x * 100)}% across, ${Math.round(point.y * 100)}% down`}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={drag}
      onKeyDown={nudge}
    >
      <span>{number}</span>
    </button>
  );
}

function Picker({ url }: { url: string }) {
  const pixels = usePixels(url);
  const [points, setPoints] = useState(START);
  const colorAt = ({ x, y }: Point): Rgb =>
    pixels
      ? averageColor(
          pixels,
          Math.round(x * (pixels.width - 1)),
          Math.round(y * (pixels.height - 1)),
        )
      : [128, 128, 128];
  const [first, second] = points;
  const colors = [colorAt(first), colorAt(second)] as const;
  const ratio = contrastRatio(...colors);

  return (
    <>
      <div className={s.picture}>
        <img src={url} alt="" draggable={false} />
        {pixels && (
          <>
            <Handle
              number={1}
              point={first}
              color={colors[0]}
              onMove={(point) => setPoints([point, second])}
            />
            <Handle
              number={2}
              point={second}
              color={colors[1]}
              onMove={(point) => setPoints([first, point])}
            />
          </>
        )}
      </div>
      {pixels && (
        <div className={s.result}>
          <ul className={s.colors}>
            {colors.map((color, index) => (
              <li key={index}>
                <span className={s.swatch} style={{ background: toHex(color) }} />
                <span className={s.number}>{index + 1}</span>
                {toHex(color)}
              </li>
            ))}
          </ul>
          <p aria-live="polite">
            <strong>{ratio.toFixed(1)} to 1</strong>
            {meaningOf(ratio)}
          </p>
        </div>
      )}
    </>
  );
}

/** Measures the contrast between two spots of a thumbnail, such as text and its background. */
export function ContrastDialog({ project }: { project: Project }) {
  const open = useSession((state) => state.contrastOpen);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const withImage = project.doc.variations.filter(({ thumbnail }) => thumbnail !== null);
  const current =
    withImage.find(({ id }) => id === (chosenId ?? project.view.activeVariationId)) ?? withImage[0];
  const url = useImageUrl(current?.thumbnail?.ref ?? null);
  const close = () => {
    setSession({ contrastOpen: false });
    setChosenId(null);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Contrast between two spots"
      description="Drag one point onto your text or subject and the other onto what is behind it. The arrow keys move a point too."
    >
      {withImage.length > 1 && (
        <div className={s.variations}>
          <Segmented
            label="Variation"
            value={current?.id ?? ''}
            options={withImage.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={setChosenId}
          />
        </div>
      )}
      {current && url ? (
        <Picker key={current.id} url={url} />
      ) : (
        <p>Add a thumbnail first, then measure it here.</p>
      )}
      <p className={s.note}>
        This is the contrast ratio from the web accessibility guidelines. It describes legibility,
        not how well a thumbnail will do.
      </p>
    </Dialog>
  );
}

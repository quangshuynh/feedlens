import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { showVariation } from '@/state/actions';
import { useImageUrls } from '@/state/images';
import { Brackets } from '@/ui/Brackets';
import { Button, IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Segmented } from '@/ui/Segmented';
import { Stage } from '../workspace/Stage';
import s from './FlipView.module.css';
import type { ViewProps } from './views';

const SPEEDS = [
  { value: '0.5', label: '0.5 s' },
  { value: '1', label: '1 s' },
  { value: '2', label: '2 s' },
] as const;

type Speed = (typeof SPEEDS)[number]['value'];

/** Moves on by itself while `playing`. */
function useAutoAdvance(playing: boolean, seconds: number, advance: () => void) {
  const latest = useRef(advance);
  useEffect(() => {
    latest.current = advance;
  });
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => latest.current(), seconds * 1000);
    return () => clearInterval(timer);
  }, [playing, seconds]);
}

/** Swaps candidates in the same spot, so the eye catches exactly what changes. */
export function FlipView({ project, candidates, activeId }: ViewProps) {
  const { view } = project;
  const [currentId, setCurrentId] = useState(activeId);
  const [followed, setFollowed] = useState(view);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('1');
  const urlOf = useImageUrls(candidates.map(({ thumbnail }) => thumbnail?.ref ?? null));

  // The variation shortcuts keep working here: whatever they open is shown next. The view is a new
  // one also when they open the variation that was open before.
  if (view !== followed) {
    setFollowed(view);
    if (activeId) setCurrentId(activeId);
  }

  const found = candidates.findIndex(({ id }) => id === currentId);
  const index = Math.max(0, found);
  const neighbor = (offset: number) =>
    candidates[(index + offset + candidates.length) % candidates.length]?.id ?? null;
  // Every change of the open variation is saved, which would never end while this plays.
  useAutoAdvance(playing && candidates.length > 1, Number(speed), () => setCurrentId(neighbor(1)));

  const show = (id: string | null) => {
    setCurrentId(id);
    if (activeId && id) showVariation(id);
  };

  const current = candidates[index];
  if (!current) return null;
  return (
    <div className={s.flip}>
      <Stage project={project} entry={current} />
      <div className={s.controls}>
        <div className={s.transport}>
          <IconButton
            label="Previous"
            side="top"
            icon={<ChevronLeft size={18} />}
            onClick={() => show(neighbor(-1))}
          />
          <Button
            icon={playing ? <Pause size={15} /> : <Play size={15} />}
            disabled={candidates.length < 2}
            onClick={() => {
              setPlaying(!playing);
              if (playing) show(current.id);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </Button>
          <IconButton
            label="Next"
            side="top"
            icon={<ChevronRight size={18} />}
            onClick={() => show(neighbor(1))}
          />
        </div>
        <Segmented label="Seconds for each" value={speed} options={SPEEDS} onChange={setSpeed} />
        <ul className={s.frames}>
          {candidates.map(({ id, label, thumbnail }) => {
            const url = urlOf(thumbnail?.ref ?? null);
            const active = id === current.id;
            return (
              <li key={id}>
                <button
                  type="button"
                  className={cx(s.frame, active && s.active)}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => {
                    setPlaying(false);
                    show(id);
                  }}
                >
                  <span className={s.picture}>
                    {url && <img src={url} alt="" />}
                    {active && <Brackets gap={3} arm={8} weight={1.5} />}
                  </span>
                  <span className={s.label} dir="auto">
                    {label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

import type { Candidate } from '@/core/candidates';
import { Button } from '@/ui/Button';
import type { BlindTest } from './blind';
import s from './BlindBar.module.css';

interface BlindBarProps {
  test: BlindTest;
  candidates: readonly Candidate[];
  onReveal: () => void;
  onRestart: () => void;
  onStop: () => void;
}

const times = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`);

export function BlindBar({ test, candidates, onReveal, onRestart, onStop }: BlindBarProps) {
  const { picks, rounds, revealed } = test;
  if (!revealed) {
    return (
      <div className={s.bar}>
        <div className={s.report} role="status">
          <p>
            <strong>Which one would you click?</strong>{' '}
            {rounds === 0
              ? 'Names are hidden and the order changes after each pick.'
              : `Picked ${times(rounds)}. Pick again, or see what you chose.`}
          </p>
        </div>
        <Button variant="primary" disabled={rounds === 0} onClick={onReveal}>
          Reveal picks
        </Button>
        <Button variant="ghost" onClick={onStop}>
          Stop
        </Button>
      </div>
    );
  }
  const results = candidates
    .map((candidate) => ({ ...candidate, count: picks[candidate.id] ?? 0 }))
    .toSorted((a, b) => b.count - a.count);
  return (
    <div className={s.bar}>
      {/* The same element as before, so that screen readers announce the result. */}
      <div className={s.report} role="status">
        <ul>
          {results.map(({ id, label, count }) => (
            <li key={id}>
              <strong dir="auto">{label}</strong>
              <span className={s.track}>
                <span style={{ width: `${(count / rounds) * 100}%` }} />
              </span>
              {count} of {rounds}
            </li>
          ))}
        </ul>
        <p className={s.note}>
          These are the picks made on this screen. They do not predict what viewers will do.
        </p>
      </div>
      <Button onClick={onRestart}>Test again</Button>
      <Button variant="ghost" onClick={onStop}>
        Done
      </Button>
    </div>
  );
}

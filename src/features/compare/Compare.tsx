import { Copy, Plus } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { hrefTo } from '@/app/router';
import { buildCandidates, comparedIn, comparisonNote, type Candidate } from '@/core/candidates';
import type { Project } from '@/core/types';
import { addThumbnails, copyVariation, keepAsVariation, showVariation } from '@/state/actions';
import { setLab } from '@/state/studio';
import { Button, ButtonLink } from '@/ui/Button';
import { FileButton } from '../workspace/ImagePicker';
import { setSession, useSession } from '../workspace/session';
import { inBlindOrder, recordPick, startBlindTest, type BlindTest } from './blind';
import { BlindBar } from './BlindBar';
import s from './Compare.module.css';
import { FlipView } from './FlipView';
import { LabToolbar } from './LabToolbar';
import { CardsView, FeedView, SizesView, TitlesView } from './views';

const VIEWS = { cards: CardsView, feed: FeedView, sizes: SizesView, titles: TitlesView };

function NotEnough({ project }: { project: Project }) {
  const [only] = project.doc.variations;
  return (
    <div className={s.empty}>
      <h2>Add a second variation to compare</h2>
      <p>
        Try another thumbnail with the same title, or duplicate this variation and reword the title.
      </p>
      <div>
        <FileButton
          multiple
          label="Add thumbnails to compare"
          className={s.upload}
          onFiles={(files) => void addThumbnails(files)}
        >
          <Plus size={16} />
          Add thumbnails
        </FileButton>
        {only && (
          <Button icon={<Copy size={16} />} onClick={() => copyVariation(only.id)}>
            Duplicate {only.name}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Puts variations next to each other under the same conditions. */
export function Compare({ project }: { project: Project }) {
  const { lab, doc, view } = project;
  const blindTest = useSession((state) => state.blindTest);
  const test = blindTest?.projectId === project.id ? blindTest.test : null;
  const setTest = (next: BlindTest | null) =>
    setSession({ blindTest: next && { projectId: project.id, test: next } });
  const testButton = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const compareBy = comparedIn(lab);
  const note = comparisonNote(doc.variations, compareBy);
  const candidates = useMemo(
    () => buildCandidates(doc.variations, compareBy, lab.sharedVariationId),
    [doc.variations, compareBy, lab.sharedVariationId],
  );
  const hidden = test !== null && !test.revealed;
  const ordered = hidden ? inBlindOrder(candidates, test) : candidates;
  // Numbers take the place of names. As ids, they also keep every card where it is when the order
  // changes, so the keyboard does not follow the one that was picked.
  const shown = hidden
    ? ordered.map((candidate, index) => ({
        ...candidate,
        id: `${index}`,
        label: `${index + 1}`,
      }))
    : ordered;
  const activeId = compareBy === 'variations' && !hidden ? view.activeVariationId : null;

  const start = () => {
    if (lab.view !== 'cards' && lab.view !== 'feed') setLab({ view: 'cards' });
    setTest(startBlindTest(candidates.map(({ id }) => id)));
  };

  const restart = () => {
    flushSync(start);
    canvas.current?.querySelector('button')?.focus();
  };

  const stop = () => {
    testButton.current?.focus();
    setTest(null);
  };

  const pick = (candidate: Candidate | undefined) => {
    if (test && candidate) setTest(recordPick(test, candidate.id));
  };

  const renderLabel = (candidate: Candidate, index: number) => {
    if (hidden) {
      return (
        <div className={s.label}>
          <h2 dir="auto">{candidate.label}</h2>
          <Button size="small" onClick={() => pick(ordered[index])}>
            I would click this
          </Button>
        </div>
      );
    }
    return (
      <div className={s.label}>
        <h2 dir="auto">{candidate.label}</h2>
        {compareBy === 'variations' ? (
          <ButtonLink
            size="small"
            variant="ghost"
            className={s.action}
            href={hrefTo({ page: 'studio', projectId: project.id, compare: false })}
            aria-label={`Open in preview: variation ${candidate.label}`}
            onClick={() => {
              showVariation(candidate.id);
              setSession({ tab: 'preview' });
            }}
          >
            Open in preview
          </ButtonLink>
        ) : (
          <Button
            size="small"
            variant="ghost"
            className={s.action}
            aria-label={`Keep as variation: ${candidate.label}`}
            onClick={() => keepAsVariation(candidate)}
          >
            Keep as variation
          </Button>
        )}
      </div>
    );
  };

  const props = { project, candidates: shown, renderLabel, activeId };
  const View = lab.view === 'flip' ? null : VIEWS[lab.view];

  return (
    <main className={s.compare}>
      <LabToolbar
        project={project}
        blind={test !== null}
        canTest={candidates.length > 1 || test !== null}
        testButton={testButton}
        onBlindTest={() => (test ? stop() : start())}
      />
      {test && (
        <BlindBar
          test={test}
          candidates={candidates}
          onReveal={() => setTest({ ...test, revealed: true })}
          onRestart={restart}
          onStop={stop}
        />
      )}
      {note && <p className={s.note}>{note}</p>}
      {doc.variations.length < 2 ? (
        <NotEnough project={project} />
      ) : View ? (
        <div ref={canvas} className={s.canvas}>
          <View {...props} />
        </div>
      ) : (
        <FlipView {...props} />
      )}
    </main>
  );
}

import { useMemo, useState, type ReactNode } from 'react';
import { buildCandidates } from '@/core/candidates';
import type { ImageRef } from '@/core/types';
import type { LensMode } from '@/media/lens';
import { SAMPLE_COLLECTIONS, sampleProject } from '@/samples';
import { sampleUrl } from '@/samples/art';
import { ownItem } from '@/state/feed';
import { TextInput } from '@/ui/Field';
import { Scaled } from '@/ui/Scaled';
import { useElementSize } from '@/ui/useElementSize';
import { cardWidth } from '@/youtube/layout';
import { VideoCard, VideoThumbnail } from '@/youtube/VideoCard';
import { SheetImage } from '../export/compositions';
import { LensDefinition } from '../lens/LensFilter';
import { TitleFits } from '../title/TitleFits';
import { Mosaic } from '../workspace/Mosaic';
import s from './Features.module.css';

const urlOf = (ref: ImageRef | null) => (ref ? sampleUrl(ref) : null);

function useSample() {
  return useMemo(() => {
    const project = sampleProject({ youtubeTheme: 'light', desktopWidth: 1440 });
    return { project, candidates: buildCandidates(project.doc.variations, 'variations', null) };
  }, []);
}

/** Every version of the video as the home page shows it, or as a phone's channel page does. */
function SideBySide() {
  const { project, candidates } = useSample();
  const [room, setRoom] = useState<HTMLUListElement | null>(null);
  const { width } = useElementSize(room);
  const phone = width < 520;
  const card = phone
    ? ({ surface: 'channel', device: 'mobile', viewport: width, padding: 0 } as const)
    : ({ surface: 'home', device: 'desktop', viewport: 1440, padding: 12 } as const);
  const natural = phone ? width : cardWidth('home', 'desktop', 1440) + 24;
  const scale = phone ? 1 : Math.min(1, (width - 32) / 3 / natural);
  return (
    <ul ref={setRoom} className={phone ? s.rows : s.cards}>
      {width > 0 &&
        candidates.map((candidate) => (
          <li key={candidate.id}>
            <h3>{candidate.label}</h3>
            <Scaled width={natural} scale={scale}>
              <VideoCard {...card} item={ownItem(project, candidate, urlOf)} theme="light" />
            </Scaled>
          </li>
        ))}
    </ul>
  );
}

const LOOKS: readonly { label: string; mode: LensMode; blur?: number }[] = [
  { label: 'As uploaded', mode: 'none' },
  { label: 'Without color', mode: 'grayscale' },
  { label: 'Out of focus', mode: 'none', blur: 5 },
  { label: 'Two tones', mode: 'twotone' },
  { label: 'Red-green color blindness', mode: 'deuteranopia' },
];

/** One thumbnail through the inspection lenses, and at the smallest size YouTube uses. */
function Lenses() {
  const { project, candidates } = useSample();
  const [first] = candidates;
  const [room, setRoom] = useState<HTMLUListElement | null>(null);
  const { width } = useElementSize(room);
  if (!first) return null;
  const columns = width < 520 ? 2 : 3;
  const cell = (width - 16 * (columns - 1)) / columns;
  const item = ownItem(project, first, urlOf);
  return (
    <ul
      ref={setRoom}
      className={s.lenses}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {LOOKS.map(({ label, mode, blur }) => {
        const id = `look-${mode}`;
        const filter = blur ? `blur(${blur}px)` : mode === 'none' ? undefined : `url(#${id})`;
        return (
          <li key={label}>
            <LensDefinition id={id} mode={mode} threshold={0.5} />
            <VideoThumbnail item={item} theme="light" width={cell} radius={0} filter={filter} />
            <p>{label}</p>
          </li>
        );
      })}
      <li>
        <VideoThumbnail item={item} theme="light" width={Math.min(cell, 160)} radius={0} />
        <p>On a phone’s channel page</p>
      </li>
    </ul>
  );
}

const LONG_TITLE =
  'I Restored a $12 Camera Lens From a Flea Market and It Beat My $2,000 New One in Every Single Test';

/** The real measurement, open for trying out. */
function TitleCheck() {
  const [title, setTitle] = useState(LONG_TITLE);
  return (
    <div className={s.titles}>
      <label htmlFor="try-title">Type a title</label>
      <TextInput
        id="try-title"
        value={title}
        maxLength={120}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TitleFits title={title} desktopWidth={1440} mobileWidth={390} />
    </div>
  );
}

function Collections() {
  return (
    <ul className={s.collections}>
      {SAMPLE_COLLECTIONS.map(({ id, name, videos }) => (
        <li key={id}>
          <Mosaic refs={videos.map(({ key }) => `sample:${key}` as const)} />
          <h3>{name}</h3>
        </li>
      ))}
    </ul>
  );
}

const SHEET_WIDTH = 1600;

function FeedbackSheet() {
  const { project, candidates } = useSample();
  const [room, setRoom] = useState<HTMLDivElement | null>(null);
  const { width } = useElementSize(room);
  return (
    <div
      ref={setRoom}
      className={s.sheet}
      role="img"
      aria-label="An exported sheet with three versions side by side under the question: Which one would you click?"
    >
      {width > 0 && (
        <Scaled width={SHEET_WIDTH} scale={width / SHEET_WIDTH}>
          <SheetImage
            project={project}
            urlOf={urlOf}
            candidates={candidates}
            question="Which one would you click?"
            smallSizes
            credit={false}
          />
        </Scaled>
      )}
    </div>
  );
}

interface FeatureProps {
  title: string;
  text: string;
  /** Puts the example below the words, over the full width. */
  wide?: boolean;
  children: ReactNode;
}

function Feature({ title, text, wide = false, children }: FeatureProps) {
  return (
    <section className={wide ? s.wide : s.split}>
      <div className={s.words}>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className={s.example}>{children}</div>
    </section>
  );
}

export function Features() {
  return (
    <div className={s.features}>
      <Feature
        title="Compare under the same conditions"
        text="Every version gets the same page and the same neighbors. Put them side by side, switch between them in place, or hide their names and find out which one you keep choosing."
      >
        <SideBySide />
      </Feature>
      <Feature
        title="Look the way viewers look"
        text="People see your thumbnail small and in passing. Check it at the sizes YouTube uses, without color, out of focus, or as someone who is color blind sees it."
      >
        <Lenses />
      </Feature>
      <Feature
        title="Know where your title is cut off"
        text="Each page gives titles a different amount of room. FeedLens measures yours with the same type and widths, so you can keep the important words in view."
      >
        <TitleCheck />
      </Feature>
      <Feature
        wide
        title="Choose who you are up against"
        text="Start from ten sets of original sample videos, add thumbnails of your own rivals, or paste YouTube links to bring in their titles and images."
      >
        <Collections />
      </Feature>
      <Feature
        title="Ask people a clear question"
        text="Export a comparison sheet, the whole page or a single card, and share it wherever you ask for feedback. Images are sharp and carry no watermark."
      >
        <FeedbackSheet />
      </Feature>
    </div>
  );
}

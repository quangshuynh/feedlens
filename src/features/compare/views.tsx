import { useMemo, useState, type ReactNode, type UIEvent } from 'react';
import type { Candidate } from '@/core/candidates';
import { OWN_VIDEO } from '@/core/feed';
import type { Project } from '@/core/types';
import { sampleRef } from '@/samples/art';
import {
  feedItems,
  ownItem,
  searchQueryFor,
  simulatedChannel,
  subscribedChannels,
} from '@/state/feed';
import { activeVariation } from '@/core/project';
import { useImageUrls } from '@/state/images';
import { useLens } from '@/state/lens';
import { Brackets } from '@/ui/Brackets';
import { cx } from '@/ui/cx';
import { Scaled } from '@/ui/Scaled';
import { Slider } from '@/ui/Slider';
import { useElementSize } from '@/ui/useElementSize';
import {
  cardWidth,
  desktopFrame,
  homeGrid,
  SCROLLBAR,
  searchLayout,
  watchLayout,
} from '@/youtube/layout';
import { Simulation } from '@/youtube/Simulation';
import { VideoCard, VideoThumbnail } from '@/youtube/VideoCard';
import { viewportHeight } from '@/youtube/viewports';
import { lensFilter } from '../lens/lenses';
import { TitleFits } from '../title/TitleFits';
import { FeedOverlay } from '../workspace/FeedOverlay';
import s from './views.module.css';

export interface ViewProps {
  project: Project;
  candidates: readonly Candidate[];
  /** The heading above a candidate. */
  renderLabel: (candidate: Candidate, index: number) => ReactNode;
  /** The candidate that is open in the preview. */
  activeId: string | null;
}

type UrlOf = ReturnType<typeof useImageUrls>;

function useCandidateUrls(candidates: readonly Candidate[], project: Project): UrlOf {
  const { competitors, uploads, channel } = project.doc;
  const refs = useMemo(
    () => [
      channel.avatar,
      ...candidates.map(({ thumbnail }) => thumbnail?.ref ?? null),
      ...[...competitors.videos, ...uploads.videos].flatMap((video) => [
        video.thumbnail,
        video.channel.avatar,
      ]),
    ],
    [candidates, competitors, uploads, channel.avatar],
  );
  return useImageUrls(refs);
}

const CARD_GAP = 28;
/** Cards may shrink this much to stand next to each other instead of below each other. */
const SMALLEST_PAIR = 0.7;

/** Every candidate on its own, at the size its page would give it. */
export function CardsView({ project, candidates, renderLabel, activeId }: ViewProps) {
  const { surface, device, youtubeTheme, desktopWidth, mobileWidth } = project.view;
  const { showThumbnails, showTitles } = project.lab;
  const viewport = device === 'desktop' ? desktopWidth : mobileWidth;
  const padding = device === 'desktop' ? 16 : 0;
  const lens = useLens();
  const urlOf = useCandidateUrls(candidates, project);
  const [room, setRoom] = useState<HTMLUListElement | null>(null);
  const { width: available } = useElementSize(room);
  const natural = cardWidth(surface, device, viewport) + padding * 2;
  const paired = (available - CARD_GAP) / 2 / natural;
  const scale =
    available > 0 ? Math.min(1, paired >= SMALLEST_PAIR ? paired : available / natural) : 1;
  return (
    <ul
      ref={setRoom}
      className={s.cards}
      style={{
        gridTemplateColumns: `repeat(auto-fill, ${Math.floor(natural * scale)}px)`,
        columnGap: CARD_GAP,
      }}
    >
      {candidates.map((candidate, index) => (
        <li key={candidate.id}>
          {renderLabel(candidate, index)}
          <div className={s.sheet}>
            <Scaled width={natural} scale={scale}>
              <VideoCard
                item={ownItem(project, candidate, urlOf)}
                surface={surface}
                device={device}
                theme={youtubeTheme}
                viewport={viewport}
                hideTitles={!showTitles}
                hideThumbnails={!showThumbnails}
                filter={lensFilter(lens)}
                padding={padding}
              />
            </Scaled>
            {candidate.id === activeId && <Brackets gap={7} arm={16} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

const FEED_GAP = 28;

/** Pages side by side stay on the same spot while any one of them scrolls. */
function useLinkedScrolling(pages: HTMLElement | null) {
  const scrollersIn = (list: HTMLElement) =>
    [...list.querySelectorAll<HTMLElement>('[data-page]')].map(
      (page) => page.querySelector<HTMLElement>('[data-yt-scroller]') ?? page,
    );
  // Scroll events do not bubble, so this listens on the way down.
  return (event: UIEvent<HTMLElement>) => {
    const { scrollTop } = event.target as HTMLElement;
    if (!pages) return;
    for (const scroller of scrollersIn(pages)) {
      if (Math.abs(scroller.scrollTop - scrollTop) > 1) scroller.scrollTop = scrollTop;
    }
  };
}

function columnsFor(device: string, count: number, available: number, pageWidth: number): number {
  if (device === 'mobile') {
    return Math.max(1, Math.min(count, Math.floor((available + FEED_GAP) / (300 + FEED_GAP))));
  }
  if (available < 720 || count === 1) return 1;
  return available >= 1500 && count > 4 && pageWidth < 1600 ? 3 : 2;
}

/** The same page for every candidate, with only the creator's slot changing. */
export function FeedView({ project, candidates, renderLabel, activeId }: ViewProps) {
  const { surface, device, youtubeTheme, desktopWidth, mobileWidth, showMarker } = project.view;
  const { showThumbnails, showTitles } = project.lab;
  const lens = useLens();
  const urlOf = useCandidateUrls(candidates, project);
  const [pages, setPages] = useState<HTMLUListElement | null>(null);
  const onScrollCapture = useLinkedScrolling(pages);
  const { width: available } = useElementSize(pages);

  const phone = device === 'mobile';
  const viewport = phone ? mobileWidth : desktopWidth;
  const pageWidth = phone ? viewport : viewport - SCROLLBAR;
  const screen = viewportHeight(device, viewport);
  const columns = columnsFor(device, candidates.length, available, pageWidth);
  const scale = Math.min(1, (available - FEED_GAP * (columns - 1)) / columns / pageWidth);
  const query = searchQueryFor(activeVariation(project).title);

  return (
    <ul
      ref={setPages}
      className={s.pages}
      style={{ gridTemplateColumns: `repeat(${columns}, ${pageWidth * scale}px)`, gap: FEED_GAP }}
      onScrollCapture={onScrollCapture}
    >
      {available > 0 &&
        candidates.map((candidate, index) => (
          <li key={candidate.id}>
            {renderLabel(candidate, index)}
            <div className={s.sheet}>
              {/* A scrolling region needs to be reachable with the keyboard. */}
              <div
                className={cx(s.page, phone && s.phone)}
                style={{ height: screen * scale }}
                data-page
                role="region"
                aria-label={`Page with ${candidate.label}`}
                // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                tabIndex={0}
              >
                <Scaled width={pageWidth} scale={scale}>
                  <Simulation
                    surface={surface}
                    device={device}
                    theme={youtubeTheme}
                    viewport={viewport}
                    items={feedItems(project, urlOf, candidate)}
                    channel={simulatedChannel(project, urlOf)}
                    subscriptions={subscribedChannels(project, urlOf)}
                    searchQuery={query}
                    nowPlayingUrl={urlOf(sampleRef('stills/now-playing'))}
                    hideTitles={!showTitles}
                    hideThumbnails={!showThumbnails}
                    screenHeight={phone ? screen : undefined}
                    filter={lensFilter(lens)}
                    overlay={
                      <FeedOverlay scale={scale} showMarker={showMarker} selectedId={OWN_VIDEO} />
                    }
                  />
                </Scaled>
              </div>
              {candidate.id === activeId && <Brackets gap={7} arm={16} />}
            </div>
          </li>
        ))}
    </ul>
  );
}

interface Size {
  label: string;
  width: number;
  radius: number;
}

/** Every place that shows thumbnails, from the smallest to the largest at these window widths. */
function sizesFor(desktopWidth: number, mobileWidth: number): Size[] {
  const frame = desktopFrame(desktopWidth);
  const watch = watchLayout(frame);
  return [
    { label: 'Phone channel page', width: 160, radius: 8 },
    {
      label: 'Suggested videos',
      width: Math.round(watch.secondary * watch.thumbnailShare),
      radius: 8,
    },
    { label: 'Home', width: Math.round(homeGrid(frame).itemWidth), radius: 12 },
    { label: 'Phone feeds', width: mobileWidth, radius: 0 },
    { label: 'Search results', width: Math.round(searchLayout(frame).thumbnailWidth), radius: 12 },
  ].sort((a, b) => a.width - b.width);
}

/** Thumbnails at true size. */
export function SizesView({ project, candidates }: ViewProps) {
  const { youtubeTheme, desktopWidth, mobileWidth } = project.view;
  const [custom, setCustom] = useState(96);
  const lens = useLens();
  const urlOf = useCandidateUrls(candidates, project);

  const row = ({ label, width, radius }: Size, control?: ReactNode) => (
    <section key={label} className={s.size}>
      <header>
        <h2>{label}</h2>
        {control ?? <p>{width} px wide</p>}
      </header>
      <ul>
        {candidates.map((candidate) => (
          <li key={candidate.id}>
            <VideoThumbnail
              item={ownItem(project, candidate, urlOf)}
              theme={youtubeTheme}
              width={width}
              radius={radius}
              filter={lensFilter(lens)}
            />
            <span>{candidate.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className={s.sizes}>
      {row(
        { label: 'Any size', width: custom, radius: 4 },
        <Slider
          label="Width"
          value={custom}
          min={40}
          max={320}
          step={4}
          format={(value) => `${value} px`}
          onChange={setCustom}
        />,
      )}
      {sizesFor(desktopWidth, mobileWidth).map((size) => row(size))}
    </div>
  );
}

/** Every title with the places that cut it off. */
export function TitlesView({ project, candidates }: ViewProps) {
  const { desktopWidth, mobileWidth } = project.view;
  return (
    <ul className={s.titles}>
      {candidates.map(({ id, label, title }) => (
        <li key={id}>
          <p className={s.titleLabel}>{label}</p>
          <h2 dir="auto">{title.trim() || 'No title yet'}</h2>
          <TitleFits title={title} desktopWidth={desktopWidth} mobileWidth={mobileWidth} />
        </li>
      ))}
    </ul>
  );
}

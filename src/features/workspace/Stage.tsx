import { useMemo, useState } from 'react';
import { hrefTo } from '@/app/router';
import { activeVariation, refsInDoc } from '@/core/project';
import type { Project } from '@/core/types';
import { sampleRef } from '@/samples/art';
import {
  type Entry,
  feedItems,
  listKeyFor,
  searchQueryFor,
  simulatedChannel,
  subscribedChannels,
} from '@/state/feed';
import { useImageUrls } from '@/state/images';
import { useLens } from '@/state/lens';
import { selectVideo, useStudio } from '@/state/studio';
import { cx } from '@/ui/cx';
import { useElementSize } from '@/ui/useElementSize';
import { SCROLLBAR } from '@/youtube/layout';
import { Simulation } from '@/youtube/Simulation';
import { viewportHeight } from '@/youtube/viewports';
import { lensFilter } from '../lens/lenses';
import { FeedOverlay, type Box } from './FeedOverlay';
import { useSession } from './session';
import s from './Stage.module.css';
import { surfaceOf } from './surfaces';
import { useLayoutSize } from './useLayoutSize';

/** Height of the fixed bars on YouTube's mobile site. */
const PHONE_BARS = 48 + 57;

const ordinals = new Intl.PluralRules('en', { type: 'ordinal' });
const SUFFIXES: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'st', two: 'nd', few: 'rd' };
const ordinal = (value: number) => `${value}${SUFFIXES[ordinals.select(value)] ?? 'th'}`;

function Placement({ project, box, fold }: { project: Project; box: Box | null; fold: number }) {
  const list = project.doc[listKeyFor(project.view.surface)];
  if (!box) return null;
  const where =
    box.thumbnailBottom <= fold
      ? 'visible without scrolling'
      : box.top < fold
        ? 'partly visible before scrolling'
        : 'below the first screen';
  return (
    <p>
      Your video is {ordinal(list.position + 1)} of {list.videos.length + 1}, {where}.
    </p>
  );
}

interface StageProps {
  project: Project;
  /** Shown in the creator's slot instead of the active variation. */
  entry?: Entry;
}

/** The simulated page on a neutral stage. */
export function Stage({ project, entry }: StageProps) {
  const { view, doc } = project;
  const lens = useLens();
  const zoom = useSession((state) => state.zoom);
  const selectedId = useStudio((state) => state.selectedId);
  const narrow = useLayoutSize() === 'narrow';
  const [box, setBox] = useState<Box | null>(null);

  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [sheet, setSheet] = useState<HTMLDivElement | null>(null);
  const room = useElementSize(stage);
  const natural = useElementSize(sheet);

  const urlOf = useImageUrls(useMemo(() => [...refsInDoc(doc)], [doc]));
  const items = useMemo(() => feedItems(project, urlOf, entry), [project, urlOf, entry]);

  const phone = view.device === 'mobile';
  const viewport = phone ? view.mobileWidth : view.desktopWidth;
  const screen = viewportHeight(view.device, viewport);
  const pageWidth = phone ? viewport : viewport - SCROLLBAR;
  const gutter = narrow ? 0 : 28;

  const acrossFit = (room.width - gutter * 2) / pageWidth;
  const downFit = (room.height - gutter * 2) / screen;
  // A phone screen is shown whole. A desktop page is as tall as its content and scrolls.
  const fit = phone && !narrow ? Math.min(acrossFit, downFit) : acrossFit;
  const scale = zoom === 'fit' || narrow ? Math.min(1, Math.max(0.1, fit)) : zoom;

  return (
    <div className={s.wrap}>
      {/* Clicking a card is a shortcut. The feed list offers the same choice to everyone. */}
      {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-noninteractive-element-interactions */}
      <div
        ref={setStage}
        className={cx(s.stage, narrow && s.flush)}
        role="region"
        aria-label={`Simulated YouTube page: ${surfaceOf(view.surface).label}`}
        // Lets keyboard users scroll the page.
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
        tabIndex={0}
        onClick={(event) => {
          const card = (event.target as HTMLElement).closest('[data-feed-id]');
          const id = card?.getAttribute('data-feed-id');
          if (id) selectVideo(id);
        }}
      >
        {room.width > 0 && (
          <div
            className={s.frame}
            style={{ width: pageWidth * scale, height: natural.height * scale }}
          >
            <div
              ref={setSheet}
              className={cx(s.sheet, phone && !narrow && s.phone)}
              style={{ width: pageWidth, transform: `scale(${scale})` }}
            >
              <Simulation
                surface={view.surface}
                device={view.device}
                theme={view.youtubeTheme}
                viewport={viewport}
                items={items}
                channel={simulatedChannel(project, urlOf)}
                subscriptions={subscribedChannels(project, urlOf)}
                searchQuery={searchQueryFor(activeVariation(project).title)}
                hideTitles={entry && !project.lab.showTitles}
                hideThumbnails={entry && !project.lab.showThumbnails}
                nowPlayingUrl={urlOf(sampleRef('stills/now-playing'))}
                screenHeight={phone && !narrow ? screen : undefined}
                filter={lensFilter(lens)}
                overlay={
                  <FeedOverlay
                    scale={scale}
                    showMarker={view.showMarker}
                    selectedId={selectedId}
                    onMeasure={setBox}
                  />
                }
              />
            </div>
          </div>
        )}
      </div>
      <div className={s.caption}>
        <Placement project={project} box={box} fold={phone ? screen - PHONE_BARS : screen} />
        <p className={s.disclaimer}>
          Simulated. YouTube varies by account, device, experiment and region.{' '}
          <a href={hrefTo({ page: 'about' })}>Limitations</a>
        </p>
      </div>
    </div>
  );
}

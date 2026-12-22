import type { ReactNode } from 'react';
import { Logomark } from '@/brand/Logo';
import type { Candidate } from '@/core/candidates';
import { OWN_VIDEO } from '@/core/feed';
import { activeVariation } from '@/core/project';
import type { ImageRef, Project } from '@/core/types';
import { sampleRef } from '@/samples/art';
import {
  feedItems,
  ownItem,
  searchQueryFor,
  simulatedChannel,
  subscribedChannels,
} from '@/state/feed';
import { Scaled } from '@/ui/Scaled';
import { cardWidth, SCROLLBAR } from '@/youtube/layout';
import { Simulation } from '@/youtube/Simulation';
import { VideoCard, VideoThumbnail } from '@/youtube/VideoCard';
import { viewportHeight } from '@/youtube/viewports';
import { FeedOverlay } from '../workspace/FeedOverlay';
import { surfaceOf } from '../workspace/surfaces';
import s from './compositions.module.css';
import { comparisonColumns, viewportOf } from './arrangement';

export interface CompositionProps {
  project: Project;
  urlOf: (ref: ImageRef | null) => string | null | undefined;
  /** The live lens, for the preview only. Exports apply it to the finished pixels. */
  filter?: string;
}

const CARD_PADDING = 24;
const SHEET_WIDTH = 1600;
const SHEET_MARGIN = 64;
const SHEET_GAP = 40;

/** The active variation as one video. */
export function CardImage({ project, urlOf, filter }: CompositionProps) {
  const { surface, device, youtubeTheme } = project.view;
  return (
    <VideoCard
      item={ownItem(project, activeVariation(project), urlOf)}
      surface={surface}
      device={device}
      theme={youtubeTheme}
      viewport={viewportOf(project)}
      padding={CARD_PADDING}
      filter={filter}
    />
  );
}

interface PageImageProps extends CompositionProps {
  wholePage: boolean;
  marker: boolean;
}

/** The simulated page, either complete or cut at the bottom of the first screen. */
export function PageImage({ project, urlOf, filter, wholePage, marker }: PageImageProps) {
  const { surface, device, youtubeTheme } = project.view;
  const viewport = viewportOf(project);
  const screen = viewportHeight(device, viewport);
  const phone = device === 'mobile';
  return (
    <div
      className={s.page}
      style={{
        width: phone ? viewport : viewport - SCROLLBAR,
        height: wholePage || phone ? undefined : screen,
      }}
    >
      <Simulation
        surface={surface}
        device={device}
        theme={youtubeTheme}
        viewport={viewport}
        items={feedItems(project, urlOf)}
        channel={simulatedChannel(project, urlOf)}
        subscriptions={subscribedChannels(project, urlOf)}
        searchQuery={searchQueryFor(activeVariation(project).title)}
        nowPlayingUrl={urlOf(sampleRef('stills/now-playing'))}
        screenHeight={phone && !wholePage ? screen : undefined}
        filter={filter}
        overlay={<FeedOverlay scale={1} showMarker={marker} selectedId={OWN_VIDEO} />}
      />
    </div>
  );
}

interface CandidatesProps extends CompositionProps {
  candidates: readonly Candidate[];
}

function CandidateCard({
  project,
  urlOf,
  filter,
  candidate,
  padding,
}: CompositionProps & { candidate: Candidate; padding: number }) {
  const { surface, device, youtubeTheme } = project.view;
  const { showTitles, showThumbnails } = project.lab;
  return (
    <VideoCard
      item={ownItem(project, candidate, urlOf)}
      surface={surface}
      device={device}
      theme={youtubeTheme}
      viewport={viewportOf(project)}
      padding={padding}
      hideTitles={!showTitles}
      hideThumbnails={!showThumbnails}
      filter={filter}
    />
  );
}

/** Every candidate at its natural size with a label, and nothing else. */
export function ComparisonImage({ project, urlOf, filter, candidates }: CandidatesProps) {
  const { surface, device, youtubeTheme } = project.view;
  const width = cardWidth(surface, device, viewportOf(project)) + 32;
  const columns = comparisonColumns(width, candidates.length);
  return (
    <div className={s.comparison} data-theme={youtubeTheme}>
      <ul style={{ gridTemplateColumns: `repeat(${columns}, ${width}px)` }}>
        {candidates.map((candidate) => (
          <li key={candidate.id}>
            <h3>{candidate.label}</h3>
            <CandidateCard
              project={project}
              urlOf={urlOf}
              filter={filter}
              candidate={candidate}
              padding={16}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SheetProps extends CandidatesProps {
  question: string;
  smallSizes: boolean;
  credit: boolean;
}

/** A sheet for asking other people, with everything they need to answer. */
export function SheetImage({
  project,
  urlOf,
  filter,
  candidates,
  question,
  smallSizes,
  credit,
}: SheetProps) {
  const { surface, device, youtubeTheme } = project.view;
  const { showThumbnails } = project.lab;
  const natural = cardWidth(surface, device, viewportOf(project)) + 32;
  const columns = comparisonColumns(natural, candidates.length);
  const room = SHEET_WIDTH - SHEET_MARGIN * 2;
  // Small cards may grow up to this width, and wide search results keep the size of their page.
  const largest = Math.max(860, natural);
  const cell = Math.min((room - SHEET_GAP * (columns - 1)) / columns, largest);
  const context = `Simulated YouTube ${surfaceOf(surface).label.toLowerCase()} on ${
    device === 'desktop' ? 'desktop' : 'a phone'
  }`;
  const thumbnail = (candidate: Candidate, width: number): ReactNode => (
    <VideoThumbnail
      item={ownItem(project, candidate, urlOf)}
      theme={youtubeTheme}
      width={width}
      radius={8}
      filter={filter}
    />
  );
  return (
    <article className={s.sheet} data-theme={youtubeTheme} style={{ width: SHEET_WIDTH }}>
      {question.trim() && <h2>{question.trim()}</h2>}
      <ul
        className={s.cells}
        style={{ gridTemplateColumns: `repeat(${columns}, ${cell}px)`, gap: `36px ${SHEET_GAP}px` }}
      >
        {candidates.map((candidate) => (
          <li key={candidate.id}>
            <h3>{candidate.label}</h3>
            <Scaled width={natural} scale={cell / natural}>
              <CandidateCard
                project={project}
                urlOf={urlOf}
                filter={filter}
                candidate={candidate}
                padding={16}
              />
            </Scaled>
          </li>
        ))}
      </ul>
      {smallSizes && showThumbnails && (
        <section className={s.small}>
          <h4>As small as on a phone</h4>
          <ul>
            {candidates.map((candidate) => (
              <li key={candidate.id}>
                <span>{candidate.label}</span>
                {thumbnail(candidate, 160)}
              </li>
            ))}
          </ul>
        </section>
      )}
      <footer>
        <span>{context}</span>
        {credit && (
          <span className={s.credit}>
            <Logomark size={22} />
            Made with FeedLens
          </span>
        )}
      </footer>
    </article>
  );
}

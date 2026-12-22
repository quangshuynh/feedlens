import { Monitor, Moon, Smartphone, Sun } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Device, Project, ProjectView, Surface, YouTubeTheme } from '@/core/types';
import { sampleProject } from '@/samples';
import { sampleRef, sampleUrl } from '@/samples/art';
import { feedItems, searchQueryFor, simulatedChannel, subscribedChannels } from '@/state/feed';
import { OWN_VIDEO } from '@/state/studio';
import { Brackets } from '@/ui/Brackets';
import { cx } from '@/ui/cx';
import { Scaled } from '@/ui/Scaled';
import { Segmented } from '@/ui/Segmented';
import { useElementSize } from '@/ui/useElementSize';
import { SCROLLBAR } from '@/youtube/layout';
import { Simulation } from '@/youtube/Simulation';
import { FeedOverlay } from '../workspace/FeedOverlay';
import { SURFACES, surfaceOf } from '../workspace/surfaces';
import { useLayoutSize } from '../workspace/useLayoutSize';
import s from './Demo.module.css';

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: <Monitor size={16} /> },
  { value: 'mobile', label: 'Phone', icon: <Smartphone size={16} /> },
] as const;

const THEMES = [
  { value: 'light', label: 'Light YouTube theme', icon: <Sun size={16} /> },
  { value: 'dark', label: 'Dark YouTube theme', icon: <Moon size={16} /> },
] as const;

/** Bundled artwork needs no loading step, unlike uploaded images. */
const urlOf = (ref: Parameters<typeof sampleUrl>[0] | null) => (ref ? sampleUrl(ref) : null);

/** The first screen of a page, cut where the frame ends. */
function FirstScreen({ project }: { project: Project }) {
  const { surface, device, youtubeTheme, desktopWidth, mobileWidth } = project.view;
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const { width, height } = useElementSize(frame);
  const phone = device === 'mobile';
  const viewport = phone ? mobileWidth : desktopWidth;
  const pageWidth = phone ? viewport : viewport - SCROLLBAR;
  const scale = Math.min(1, width / pageWidth);
  const title = project.doc.variations.find(({ id }) => id === project.view.activeVariationId);
  return (
    <div
      ref={setFrame}
      className={cx(s.screen, phone && s.phone)}
      role="img"
      aria-label={`Simulated YouTube ${surfaceOf(surface).label.toLowerCase()} page with the sample video “${title?.title}” among other videos`}
    >
      {width > 0 && (
        <Scaled width={pageWidth} scale={scale}>
          <Simulation
            surface={surface}
            device={device}
            theme={youtubeTheme}
            viewport={viewport}
            items={feedItems(project, urlOf)}
            channel={simulatedChannel(project, urlOf)}
            subscriptions={subscribedChannels(project, urlOf)}
            searchQuery={searchQueryFor(title?.title ?? '')}
            nowPlayingUrl={urlOf(sampleRef('stills/now-playing'))}
            screenHeight={phone ? height / scale : undefined}
            overlay={<FeedOverlay scale={scale} showMarker selectedId={OWN_VIDEO} />}
          />
        </Scaled>
      )}
    </div>
  );
}

/** The real preview with the sample project, small enough to understand at a glance. */
export function Demo() {
  const size = useLayoutSize();
  const [sample] = useState(() => sampleProject({ desktopWidth: 1280 }));
  const [changes, setChanges] = useState<Partial<ProjectView>>({});
  const narrow = size === 'narrow';
  const project = useMemo(() => {
    const view = { ...sample.view, ...changes, ...(narrow && { device: 'mobile' as const }) };
    // On a phone the first video fills the screen, so that is where the sample goes.
    const position = view.device === 'mobile' ? 0 : 1;
    const competitors = { ...sample.doc.competitors, position };
    return { ...sample, view, doc: { ...sample.doc, competitors } };
  }, [sample, changes, narrow]);
  const change = (patch: Partial<ProjectView>) => setChanges((old) => ({ ...old, ...patch }));

  return (
    <section className={s.demo} aria-label="Try it with a sample video">
      <div className={s.controls}>
        <Segmented<Surface>
          label="Page"
          compact={size !== 'wide'}
          value={project.view.surface}
          options={SURFACES}
          onChange={(surface) => change({ surface })}
        />
        <span className={s.spacer} />
        {!narrow && (
          <Segmented<Device>
            compact
            label="Device"
            value={project.view.device}
            options={DEVICES}
            onChange={(device) => change({ device })}
          />
        )}
        <Segmented<YouTubeTheme>
          compact
          label="YouTube theme"
          value={project.view.youtubeTheme}
          options={THEMES}
          onChange={(youtubeTheme) => change({ youtubeTheme })}
        />
      </div>
      <FirstScreen project={project} />
      <ol className={s.versions}>
        {project.doc.variations.map(({ id, name, title, thumbnail }) => {
          const active = id === project.view.activeVariationId;
          return (
            <li key={id}>
              <button
                type="button"
                className={cx(s.version, active && s.active)}
                aria-current={active ? 'true' : undefined}
                onClick={() => change({ activeVariationId: id })}
              >
                <span className={s.picture}>
                  <img src={urlOf(thumbnail?.ref ?? null) ?? undefined} alt="" />
                  {active && <Brackets gap={4} arm={10} />}
                </span>
                <span className={s.name}>{name}</span>
                <span className={s.title}>{title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

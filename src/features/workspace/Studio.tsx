import { useEffect } from 'react';
import { ListVideo, MonitorPlay, SlidersHorizontal, SquareSplitHorizontal } from 'lucide-react';
import { hrefTo, navigate } from '@/app/router';
import type { Project } from '@/core/types';
import { announce } from '@/state/notices';
import { FEED_WIDTH, INSPECTOR_WIDTH, setPreferences, usePreferences } from '@/state/preferences';
import { openProject, useStudio } from '@/state/studio';
import { Button, ButtonLink } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Resizer } from '@/ui/Resizer';
import { Spinner } from '@/ui/Spinner';
import { Compare } from '../compare/Compare';
import { ExportDialog } from '../export/ExportDialog';
import { ContrastDialog } from '../lens/ContrastDialog';
import { CollectionsDialog } from './CollectionsDialog';
import { FeedPanel } from './FeedPanel';
import { Filmstrip } from './Filmstrip';
import { Header } from './Header';
import { ImportDialog } from './ImportDialog';
import { Inspector } from './Inspector';
import { Rail } from './Rail';
import { setSession, useSession, type MobileTab } from './session';
import { useShortcuts } from './shortcuts';
import { Stage } from './Stage';
import s from './Studio.module.css';
import { Toolbar } from './Toolbar';
import { useLayoutSize, type LayoutSize } from './useLayoutSize';

const TABS = [
  { tab: 'edit', label: 'Edit', icon: <SlidersHorizontal size={20} /> },
  { tab: 'preview', label: 'Preview', icon: <MonitorPlay size={20} /> },
  { tab: 'feed', label: 'Feed', icon: <ListVideo size={20} /> },
] as const;

function TabBar({ project, compare }: { project: Project; compare: boolean }) {
  const current = useSession((state) => state.tab);
  const show = (tab: MobileTab) => {
    setSession({ tab });
    if (compare) navigate({ page: 'studio', projectId: project.id, compare: false });
  };
  return (
    <nav className={s.tabs} aria-label="Workspace">
      {TABS.map(({ tab, label, icon }) => {
        const active = !compare && current === tab;
        return (
          <button
            key={tab}
            type="button"
            className={cx(s.tab, active && s.current)}
            aria-current={active ? 'page' : undefined}
            onClick={() => show(tab)}
          >
            {icon}
            {label}
          </button>
        );
      })}
      <a
        className={cx(s.tab, compare && s.current)}
        aria-current={compare ? 'page' : undefined}
        href={hrefTo({ page: 'studio', projectId: project.id, compare: true })}
      >
        <SquareSplitHorizontal size={20} />
        Compare
      </a>
    </nav>
  );
}

function Preview({ project }: { project: Project }) {
  return (
    <main className={s.main} tabIndex={-1}>
      <Toolbar project={project} />
      <Stage project={project} />
      <Filmstrip project={project} />
    </main>
  );
}

function NarrowBody({ project }: { project: Project }) {
  const tab = useSession((state) => state.tab);
  if (tab === 'feed') {
    return (
      <main className={s.main} tabIndex={-1}>
        <FeedPanel project={project} />
      </main>
    );
  }
  if (tab === 'preview') return <Preview project={project} />;
  return (
    <main className={s.main} tabIndex={-1}>
      <Filmstrip project={project} />
      <Inspector project={project} />
    </main>
  );
}

function WideBody({ project, size }: { project: Project; size: LayoutSize }) {
  const { feedOpen, feedWidth, inspectorOpen, inspectorWidth } = usePreferences();
  const drawerOpen = useSession((state) => state.drawerOpen);
  const docked = size === 'wide';
  return (
    <>
      {docked && feedOpen && (
        <div className={cx(s.side, s.left)} style={{ width: feedWidth }}>
          <FeedPanel project={project}>
            <Resizer
              label="Feed list width"
              edge="right"
              width={feedWidth}
              min={FEED_WIDTH.min}
              max={FEED_WIDTH.max}
              onResize={(width) => setPreferences({ feedWidth: width })}
              onReset={() => setPreferences({ feedWidth: FEED_WIDTH.initial })}
            />
          </FeedPanel>
        </div>
      )}
      <Preview project={project} />
      {inspectorOpen && size === 'tall' && (
        <div className={s.below}>
          <Inspector project={project} />
        </div>
      )}
      {inspectorOpen && size !== 'tall' && (
        <div className={cx(s.side, s.right)} style={{ width: inspectorWidth }}>
          <Inspector project={project}>
            <Resizer
              label="Details width"
              edge="left"
              width={inspectorWidth}
              min={INSPECTOR_WIDTH.min}
              max={INSPECTOR_WIDTH.max}
              onResize={(width) => setPreferences({ inspectorWidth: width })}
              onReset={() => setPreferences({ inspectorWidth: INSPECTOR_WIDTH.initial })}
            />
          </Inspector>
        </div>
      )}
      {!docked && drawerOpen && (
        <>
          <button
            type="button"
            className={s.scrim}
            aria-label="Close feed list"
            onClick={() => setSession({ drawerOpen: false })}
          />
          <div className={s.drawer}>
            <FeedPanel project={project} />
          </div>
        </>
      )}
    </>
  );
}

function Unavailable({ failed, projectId }: { failed: boolean; projectId: string }) {
  const title = failed ? 'This project could not be opened' : 'This project is not in this browser';
  useEffect(() => announce(title), [title]);
  return (
    <main className={s.message}>
      <h1>{title}</h1>
      <p>
        {failed
          ? 'Your browser did not return the saved project. Trying again often helps.'
          : 'Projects live only in the browser they were made in. If you exported it, you can import the file from your projects.'}
      </p>
      <div>
        {failed && (
          <Button variant="primary" onClick={() => void openProject(projectId)}>
            Try again
          </Button>
        )}
        <ButtonLink href={hrefTo({ page: 'projects' })}>Go to projects</ButtonLink>
      </div>
    </main>
  );
}

interface StudioProps {
  projectId: string;
  compare: boolean;
}

export function Studio({ projectId, compare }: StudioProps) {
  const status = useStudio((state) => (state.projectId === projectId ? state.status : 'loading'));
  const project = useStudio((state) => state.project);
  const size = useLayoutSize();
  const ready = status === 'ready' ? project : null;
  useShortcuts(ready, compare);

  useEffect(() => void openProject(projectId), [projectId]);

  return (
    <div className={cx(s.studio, size === 'narrow' && s.narrow)}>
      {size !== 'narrow' && <Rail />}
      {ready ? (
        <>
          <Header project={ready} compare={compare} />
          <div className={cx(s.body, size === 'tall' && s.stacked)}>
            {compare ? (
              <Compare project={ready} />
            ) : size === 'narrow' ? (
              <NarrowBody project={ready} />
            ) : (
              <WideBody project={ready} size={size} />
            )}
          </div>
          {size === 'narrow' && <TabBar project={ready} compare={compare} />}
          <ExportDialog project={ready} compare={compare} />
          <ContrastDialog project={ready} />
          <CollectionsDialog project={ready} />
          <ImportDialog />
        </>
      ) : status === 'missing' || status === 'failed' ? (
        <Unavailable failed={status === 'failed'} projectId={projectId} />
      ) : (
        <div className={s.message}>
          <Spinner label="Opening project" size={20} />
        </div>
      )}
    </div>
  );
}

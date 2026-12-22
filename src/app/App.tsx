import { useEffect, useRef, useState } from 'react';
import { LensFilter } from '@/features/lens/LensFilter';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { AboutPage } from '@/features/site/AboutPage';
import { GuidePage } from '@/features/site/GuidePage';
import { HomePage } from '@/features/site/HomePage';
import { PrivacyPage } from '@/features/site/PrivacyPage';
import { UnknownPage } from '@/features/site/UnknownPage';
import { closeLayers } from '@/features/workspace/session';
import { ShortcutsDialog } from '@/features/workspace/ShortcutsDialog';
import { Studio } from '@/features/workspace/Studio';
import { WindowDrop } from '@/features/workspace/WindowDrop';
import { startAutosave } from '@/state/autosave';
import { findLastProject, refreshLibrary, tidyStorage } from '@/state/library';
import { announce } from '@/state/notices';
import { startThemeSync } from '@/state/preferences';
import { useStudio } from '@/state/studio';
import { settleConfirm } from '@/ui/confirm';
import { ConfirmHost } from '@/ui/ConfirmHost';
import { startKeepingFocus } from '@/ui/focus';
import { Spinner } from '@/ui/Spinner';
import { TooltipProvider } from '@/ui/Tooltip';
import s from './App.module.css';
import { ErrorBoundary } from './ErrorBoundary';
import { Notices } from './Notices';
import { pageTitle } from './pageTitle';
import { navigate, useRoute, type Route } from './router';

/** The bare address brings people back to their work, or introduces FeedLens. */
function StartPage() {
  const [firstVisit, setFirstVisit] = useState(false);
  useEffect(() => {
    let current = true;
    void findLastProject().then((projectId) => {
      if (!current) return;
      if (projectId) navigate({ page: 'studio', projectId, compare: false }, { replace: true });
      else setFirstVisit(true);
    });
    return () => {
      current = false;
    };
  }, []);
  if (firstVisit) return <HomePage />;
  return (
    <div className={s.starting}>
      <Spinner label="Looking for your last project" size={20} />
    </div>
  );
}

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case 'start':
      return <StartPage />;
    case 'home':
      return <HomePage />;
    case 'projects':
      return <ProjectsPage />;
    case 'guide':
      return <GuidePage />;
    case 'about':
      return <AboutPage />;
    case 'privacy':
      return <PrivacyPage />;
    case 'studio':
      return <Studio projectId={route.projectId} compare={route.compare} />;
    case 'unknown':
      return <UnknownPage />;
  }
}

/** A page load moves focus to the top and reads the title. Changing the hash does neither. */
function usePageChange(route: Route) {
  const projectName = useStudio(({ project }) =>
    route.page === 'studio' && project?.id === route.projectId ? project.name : undefined,
  );
  const title = pageTitle(route, projectName);
  // A project has no name to announce until it is open.
  const named = route.page !== 'studio' || projectName !== undefined;
  const place = route.page === 'studio' ? `studio/${route.projectId}` : route.page;
  const container = useRef<HTMLDivElement>(null);
  const previous = useRef(place);
  const announced = useRef(place);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    if (previous.current === place) return;
    previous.current = place;
    window.scrollTo(0, 0);
    container.current?.focus({ preventScroll: true });
  }, [place]);

  useEffect(() => {
    if (!named || announced.current === place) return;
    announced.current = place;
    announce(document.title);
  }, [named, place]);

  return container;
}

/** The back button can leave a page while a dialog is open. The dialog must not follow along. */
function useClosingLayers() {
  useEffect(() => {
    const leave = () => {
      closeLayers();
      settleConfirm(false);
    };
    window.addEventListener('hashchange', leave);
    return () => window.removeEventListener('hashchange', leave);
  }, []);
}

export function App() {
  const route = useRoute();
  const container = usePageChange(route);

  useClosingLayers();
  useEffect(startKeepingFocus, []);
  useEffect(startThemeSync, []);
  useEffect(startAutosave, []);
  useEffect(() => {
    void refreshLibrary().then(tidyStorage);
  }, []);

  return (
    <TooltipProvider delayDuration={450} skipDelayDuration={200}>
      <ErrorBoundary>
        <div ref={container} className={s.page} tabIndex={-1}>
          <Page route={route} />
        </div>
        <ShortcutsDialog />
        <LensFilter />
        <WindowDrop />
        <ConfirmHost />
        <Notices />
      </ErrorBoundary>
    </TooltipProvider>
  );
}

import { useSyncExternalStore } from 'react';

/**
 * Routes live in the URL's hash. GitHub Pages serves one HTML file, so this is what keeps
 * refreshes, bookmarks and the back button working without a server.
 */
export type Route =
  | { page: 'start' }
  | { page: 'home' }
  | { page: 'projects' }
  | { page: 'guide' }
  | { page: 'about' }
  | { page: 'privacy' }
  | { page: 'studio'; projectId: string; compare: boolean }
  | { page: 'unknown' };

const PLAIN_PAGES = ['home', 'projects', 'guide', 'about', 'privacy'] as const;

export function parseRoute(hash: string): Route {
  const [page = '', id = '', view, ...rest] = hash.replace(/^#?\/?/, '').split('/');
  if (page === '') return { page: 'start' };
  if (page === 'studio' && id && rest.length === 0 && (!view || view === 'compare')) {
    try {
      return { page: 'studio', projectId: decodeURIComponent(id), compare: view === 'compare' };
    } catch {
      return { page: 'unknown' };
    }
  }
  const plain = PLAIN_PAGES.find((name) => name === page);
  return plain && !id ? { page: plain } : { page: 'unknown' };
}

export function hrefTo(route: Route): string {
  switch (route.page) {
    case 'start':
    case 'unknown':
      return '#/';
    case 'studio':
      return `#/studio/${encodeURIComponent(route.projectId)}${route.compare ? '/compare' : ''}`;
    default:
      return `#/${route.page}`;
  }
}

export function navigate(route: Route, { replace = false } = {}): void {
  if (replace) {
    history.replaceState(null, '', hrefTo(route));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = hrefTo(route);
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}

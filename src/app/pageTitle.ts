import type { Route } from './router';

const NAMES: Partial<Record<Route['page'], string>> = {
  projects: 'Projects',
  guide: 'Getting started',
  about: 'About',
  privacy: 'Privacy',
  unknown: 'Page not found',
};

/** The browser tab's title. The home page keeps the descriptive title from index.html. */
export function pageTitle(route: Route, projectName: string | undefined): string {
  const name = route.page === 'studio' ? projectName : NAMES[route.page];
  return name ? `${name} - FeedLens` : 'FeedLens: YouTube thumbnail and title preview';
}

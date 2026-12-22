import { create } from 'zustand';

export type ThemeChoice = 'system' | 'light' | 'dark';

export interface Preferences {
  /** Read by the inline script in index.html, so the workspace never flashes the wrong theme. */
  theme: ThemeChoice;
  /** Single-key shortcuts can clash with assistive technology, so they can be turned off. */
  shortcuts: boolean;
  feedOpen: boolean;
  feedWidth: number;
  inspectorOpen: boolean;
  inspectorWidth: number;
  /** Titles of the groups in the details panel that the creator closed. */
  closedSections: readonly string[];
  /** Adds a small "Made with FeedLens" line to exported sheets. */
  creditExports: boolean;
}

export const FEED_WIDTH = { min: 220, max: 420, initial: 268 } as const;
export const INSPECTOR_WIDTH = { min: 280, max: 460, initial: 316 } as const;

const DEFAULTS: Preferences = {
  theme: 'system',
  shortcuts: true,
  feedOpen: true,
  feedWidth: FEED_WIDTH.initial,
  inspectorOpen: true,
  inspectorWidth: INSPECTOR_WIDTH.initial,
  closedSections: [],
  creditExports: false,
};

const KEY = 'feedlens:preferences';

const isLike = (value: unknown, example: unknown) =>
  Array.isArray(example)
    ? Array.isArray(value) && value.every((item) => typeof item === 'string')
    : typeof value === typeof example;

/** Keeps only values of the expected type, so a damaged entry cannot break the workspace. */
export function readPreferences(text: string | null): Preferences {
  const preferences = { ...DEFAULTS };
  try {
    const saved: unknown = JSON.parse(text ?? '{}');
    if (typeof saved !== 'object' || saved === null) return preferences;
    for (const key of Object.keys(DEFAULTS) as (keyof Preferences)[]) {
      const value = (saved as Partial<Record<keyof Preferences, unknown>>)[key];
      if (isLike(value, DEFAULTS[key])) Object.assign(preferences, { [key]: value });
    }
  } catch {
    // Unreadable preferences fall back to the defaults.
  }
  if (!['system', 'light', 'dark'].includes(preferences.theme)) preferences.theme = 'system';
  return preferences;
}

function load(): Preferences {
  try {
    return readPreferences(localStorage.getItem(KEY));
  } catch {
    return { ...DEFAULTS };
  }
}

export const usePreferences = create<Preferences>(load);

export function setPreferences(patch: Partial<Preferences>): void {
  usePreferences.setState(patch);
  try {
    localStorage.setItem(KEY, JSON.stringify(usePreferences.getState()));
  } catch {
    // Private windows can refuse storage. The choice still applies until the page closes.
  }
}

export function toggleSection(title: string): void {
  const { closedSections: closed } = usePreferences.getState();
  setPreferences({
    closedSections: closed.includes(title)
      ? closed.filter((other) => other !== title)
      : [...closed, title],
  });
}

export function resetPreferences(): void {
  usePreferences.setState(DEFAULTS);
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored, so there is nothing to remove.
  }
}

/** Applies the chosen theme to the page and follows the system while set to "system". */
export function startThemeSync(): () => void {
  const system = window.matchMedia('(prefers-color-scheme: light)');
  const apply = () => {
    const { theme } = usePreferences.getState();
    const resolved = theme === 'system' ? (system.matches ? 'light' : 'dark') : theme;
    document.documentElement.dataset.theme = resolved;
  };
  apply();
  const stop = usePreferences.subscribe(apply);
  system.addEventListener('change', apply);
  return () => {
    stop();
    system.removeEventListener('change', apply);
  };
}

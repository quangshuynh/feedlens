import { beforeEach, describe, expect, it } from 'vitest';
import {
  readPreferences,
  resetPreferences,
  setPreferences,
  startThemeSync,
  usePreferences,
} from './preferences';

beforeEach(resetPreferences);

describe('readPreferences', () => {
  it('uses defaults when nothing was saved', () => {
    expect(readPreferences(null)).toMatchObject({ theme: 'system', shortcuts: true });
  });

  it('keeps valid values and ignores damaged ones', () => {
    const text = JSON.stringify({ theme: 'light', feedWidth: 'wide', shortcuts: false, other: 1 });
    const preferences = readPreferences(text);
    expect(preferences).toMatchObject({ theme: 'light', shortcuts: false });
    expect(preferences.feedWidth).toBeTypeOf('number');
    expect(preferences).not.toHaveProperty('other');
  });

  it.each(['not json', '[]', 'null', '{"theme":"neon"}'])('survives %s', (text) => {
    expect(readPreferences(text).theme).toBe('system');
  });

  it.each([
    ['["Channel"]', ['Channel']],
    ['[1]', []],
    ['{}', []],
    ['null', []],
    ['"Channel"', []],
  ])('reads closed sections stored as %s', (stored, expected) => {
    const { closedSections } = readPreferences(`{"closedSections":${stored}}`);
    expect(closedSections).toEqual(expected);
  });
});

describe('preferences', () => {
  it('remembers changes for the next visit', () => {
    setPreferences({ theme: 'dark', feedOpen: false });
    const stored = readPreferences(localStorage.getItem('feedlens:preferences'));
    expect(stored).toMatchObject({ theme: 'dark', feedOpen: false });
  });

  it('still applies a choice when the browser refuses to store it', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException('denied', 'SecurityError');
    };
    try {
      setPreferences({ theme: 'light' });
    } finally {
      Storage.prototype.setItem = original;
    }
    expect(usePreferences.getState().theme).toBe('light');
  });
});

describe('startThemeSync', () => {
  it('always writes a resolved theme to the page', () => {
    const stop = startThemeSync();
    expect(document.documentElement.dataset.theme).toMatch(/^(light|dark)$/);
    setPreferences({ theme: 'light' });
    expect(document.documentElement.dataset.theme).toBe('light');
    setPreferences({ theme: 'dark' });
    expect(document.documentElement.dataset.theme).toBe('dark');
    stop();
    setPreferences({ theme: 'light' });
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

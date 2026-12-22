import { describe, expect, it } from 'vitest';

/**
 * The simulation has to look like YouTube whatever FeedLens looks like, and FeedLens must not
 * pick up YouTube's styling. Keeping each side to its own custom properties makes that a rule
 * instead of a habit.
 */
const sources = import.meta.glob<string>('../**/*.{css,ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const files = Object.entries(sources).filter(([path]) => !path.endsWith('.test.ts'));
const simulation = files.filter(([path]) => path.startsWith('./'));
const shell = files.filter(([path]) => path.startsWith('../'));

const mentioning = (group: typeof files, text: string) =>
  group.filter(([, source]) => source.includes(text)).map(([path]) => path);

describe('separation between FeedLens and the simulation', () => {
  it('reads both sides', () => {
    expect(simulation.length).toBeGreaterThan(8);
    expect(shell.length).toBeGreaterThan(8);
  });

  it('keeps FeedLens tokens out of the simulation', () => {
    expect(mentioning(simulation, '--fl-')).toEqual([]);
  });

  it('keeps YouTube tokens out of FeedLens', () => {
    expect(mentioning(shell, '--yt-')).toEqual([]);
  });

  it('cuts off inherited styles at the edge of the simulation', () => {
    expect(sources['./theme.css']).toMatch(/\.yt \{\s*all: initial;/);
  });
});

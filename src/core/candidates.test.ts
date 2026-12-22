import { describe, expect, it } from 'vitest';
import { buildCandidates, comparisonNote, MAX_COMBINATIONS } from './candidates';
import type { Thumbnail, Variation } from './types';

const image = (ref: string): Thumbnail => ({
  ref: `asset:${ref}`,
  fileName: `${ref}.png`,
  mime: 'image/png',
  bytes: 1,
  width: 1280,
  height: 720,
});

const variations: Variation[] = [
  { id: '1', name: 'A', title: 'First', thumbnail: image('x') },
  { id: '2', name: 'B', title: 'Second', thumbnail: image('x') },
  { id: '3', name: 'C', title: 'Second', thumbnail: image('y') },
];

/** Variations that have nothing in common. */
const different = (count: number): Variation[] =>
  Array.from({ length: count }, (_, index) => ({
    id: String(index),
    name: String(index),
    title: `Title ${index}`,
    thumbnail: image(String(index)),
  }));

const summary = (compareBy: Parameters<typeof buildCandidates>[1], shared: string | null = null) =>
  buildCandidates(variations, compareBy, shared).map(
    (item) => `${item.label}: ${item.title} / ${item.thumbnail?.ref}`,
  );

describe('buildCandidates', () => {
  it('compares variations exactly as they were made', () => {
    expect(summary('variations')).toEqual([
      'A: First / asset:x',
      'B: Second / asset:x',
      'C: Second / asset:y',
    ]);
  });

  it('compares each distinct thumbnail with one shared title, and names all who use it', () => {
    expect(summary('thumbnails', '3')).toEqual(['A, B: Second / asset:x', 'C: Second / asset:y']);
  });

  it('compares each distinct title with one shared thumbnail, and names all who use it', () => {
    expect(summary('titles', '3')).toEqual(['A: First / asset:y', 'B, C: Second / asset:y']);
  });

  it('pairs every distinct thumbnail with every distinct title', () => {
    expect(summary('combinations')).toEqual([
      'A image, A title: First / asset:x',
      'A image, B title: Second / asset:x',
      'C image, A title: First / asset:y',
      'C image, B title: Second / asset:y',
    ]);
  });

  it('falls back to the first variation when the shared one is gone', () => {
    expect(summary('titles', 'deleted')[0]).toBe('A: First / asset:x');
  });

  it('caps the number of combinations', () => {
    expect(buildCandidates(different(10), 'combinations', null)).toHaveLength(MAX_COMBINATIONS);
  });
});

describe('comparisonNote', () => {
  it('has nothing to add while the page shows everything', () => {
    for (const compareBy of ['variations', 'thumbnails', 'titles', 'combinations'] as const) {
      expect(comparisonNote(variations, compareBy)).toBeNull();
      expect(comparisonNote(variations.slice(0, 1), compareBy)).toBeNull();
    }
  });

  it('says why several variations leave only one thing to look at', () => {
    const [first, second, third] = variations as [Variation, Variation, Variation];
    const twins = [first, { ...first, id: '4', name: 'D' }];
    expect(comparisonNote([first, second], 'thumbnails')).toMatch('the same thumbnail');
    expect(comparisonNote([second, third], 'titles')).toMatch('the same title');
    expect(comparisonNote(twins, 'combinations')).toMatch('the same thumbnail and title');
    expect(comparisonNote(twins, 'variations')).toBeNull();
  });

  it('says how many combinations are left out', () => {
    expect(comparisonNote(different(5), 'combinations')).toMatch('24 of 25');
  });
});

import { describe, expect, it } from 'vitest';
import { buildCandidates, MAX_COMBINATIONS } from './candidates';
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

  it('compares each distinct thumbnail with one shared title', () => {
    expect(summary('thumbnails', '3')).toEqual(['A: Second / asset:x', 'C: Second / asset:y']);
  });

  it('compares each distinct title with one shared thumbnail', () => {
    expect(summary('titles', '3')).toEqual(['A: First / asset:y', 'B: Second / asset:y']);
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
    const many = Array.from({ length: 10 }, (_, index) => ({
      id: String(index),
      name: String(index),
      title: `Title ${index}`,
      thumbnail: image(String(index)),
    }));
    expect(buildCandidates(many, 'combinations', null)).toHaveLength(MAX_COMBINATIONS);
  });
});

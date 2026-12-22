import { describe, expect, it } from 'vitest';
import { differentIndex, reshuffled, seededRandom, shuffled } from './random';

describe('seededRandom', () => {
  it('repeats for the same seed and differs between seeds', () => {
    const sample = (seed: number) => Array.from({ length: 5 }, seededRandom(seed));
    expect(sample(42)).toEqual(sample(42));
    expect(sample(42)).not.toEqual(sample(43));
  });

  it('stays within [0, 1) and is roughly uniform', () => {
    const random = seededRandom(1);
    const values = Array.from({ length: 5_000 }, random);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThan(1);
    expect(values.reduce((sum, value) => sum + value, 0) / values.length).toBeCloseTo(0.5, 1);
  });
});

it('shuffles without modifying the input', () => {
  const items = [1, 2, 3, 4, 5];
  const result = shuffled(items, seededRandom(3));
  expect(items).toEqual([1, 2, 3, 4, 5]);
  expect([...result].sort()).toEqual(items);
});

it('always produces a different order when one exists', () => {
  const random = seededRandom(5);
  for (let round = 0; round < 100; round += 1) {
    expect(reshuffled(['a', 'b'], random)).toEqual(['b', 'a']);
  }
  expect(reshuffled(['only'])).toEqual(['only']);
});

it('covers every other index', () => {
  const random = seededRandom(9);
  const picks = new Set(Array.from({ length: 200 }, () => differentIndex(4, 1, random)));
  expect([...picks].sort()).toEqual([0, 2, 3]);
});

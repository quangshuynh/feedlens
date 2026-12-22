import { describe, expect, it } from 'vitest';
import { countCharacters, longestFittingPrefix, toFileName, uniqueName } from './text';

describe('countCharacters', () => {
  it('counts what a reader sees, not code units', () => {
    expect(countCharacters('café')).toBe(4);
    expect(countCharacters('👨‍👩‍👧‍👦')).toBe(1);
    expect(countCharacters('🇻🇳 đi phượt')).toBe(10);
    expect(countCharacters('カメラ修理')).toBe(5);
  });
});

describe('longestFittingPrefix', () => {
  const fitsIn = (limit: number) => (text: string) => text.length <= limit;

  it('returns the whole text when it fits', () => {
    expect(longestFittingPrefix('short', fitsIn(10))).toBe('short');
  });

  it('finds the exact cut', () => {
    expect(longestFittingPrefix('abcdefghij', fitsIn(4))).toBe('abcd');
    expect(longestFittingPrefix('abc', fitsIn(0))).toBe('');
  });

  it('never cuts through an emoji sequence', () => {
    const family = '👨‍👩‍👧‍👦';
    expect(longestFittingPrefix(`ab${family}cd`, fitsIn(6))).toBe('ab');
  });
});

it('creates readable file names in any script', () => {
  expect(toFileName('My Video: Part 2!')).toBe('my-video-part-2');
  expect(toFileName('Crème brûlée')).toBe('creme-brulee');
  expect(toFileName('カメラ 修理')).toBe('カメラ-修理');
  expect(toFileName('???')).toBe('untitled');
});

it('numbers repeated names', () => {
  expect(uniqueName('Draft', [])).toBe('Draft');
  expect(uniqueName('Draft', ['draft'])).toBe('Draft 2');
  expect(uniqueName('Draft 2', ['Draft', 'Draft 2'])).toBe('Draft 3');
});

it('uniqueName leaves numbers alone that belong to the name', () => {
  expect(uniqueName('Episode 12', ['Episode 12'])).toBe('Episode 12 2');
  expect(uniqueName('Episode 12', ['Episode 12', 'Episode 12 2'])).toBe('Episode 12 3');
});

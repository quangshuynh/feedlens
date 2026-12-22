import { describe, expect, it } from 'vitest';
import {
  formatAgeCompact,
  formatAgeLong,
  formatAspectRatio,
  formatBytes,
  formatCompactCount,
  formatDuration,
  formatSince,
  formatSubscribers,
  formatViewsLong,
  parseCount,
  parseDuration,
  plural,
} from './format';

describe('formatCompactCount', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1_000, '1K'],
    [1_999, '1.9K'],
    [9_150, '9.1K'],
    [10_900, '10K'],
    [275_400, '275K'],
    [999_999, '999K'],
    [1_350_000, '1.3M'],
    [42_800_000, '42M'],
    [2_100_000_000, '2.1B'],
  ])('shows %i as %s', (count, expected) => {
    expect(formatCompactCount(count)).toBe(expected);
  });
});

describe('formatSubscribers', () => {
  it.each([
    [0, '0'],
    [840, '840'],
    [1_150, '1.15K'],
    [48_290, '48.2K'],
    [311_900, '311K'],
    [1_240_000, '1.24M'],
    [5_119_999, '5.11M'],
  ])('shows %i as %s', (count, expected) => {
    expect(formatSubscribers(count)).toBe(expected);
  });
});

it('spells out view counts with correct plurals', () => {
  expect([0, 1, 2, 311_000].map(formatViewsLong)).toEqual([
    'No views',
    '1 view',
    '2 views',
    '311K views',
  ]);
});

describe('parseCount', () => {
  it.each([
    ['1234', 1_234],
    ['1,234,567', 1_234_567],
    ['1.2M', 1_200_000],
    ['1.1m', 1_100_000],
    ['850 k', 850_000],
    ['2b', 2_000_000_000],
    ['0', 0],
    ['.5M', 500_000],
    ['1,234.5K', 1_234_500],
    ['1,234K', 1_234_000],
    ['1.234M', 1_234_000],
  ])('reads %s', (text, expected) => {
    expect(parseCount(text)).toBe(expected);
  });

  it.each([
    ['1,5K', 1_500],
    ['1,25 M', 1_250_000],
    ['12.345', 12_345],
    ['1.234.567', 1_234_567],
    ['1.234,5K', 1_234_500],
    ['1 234 567', 1_234_567],
    ['1\u202f234', 1_234],
    ['1’234’567', 1_234_567],
    ['12,34,567', 1_234_567],
  ])('reads %s as people in other countries mean it', (text, expected) => {
    expect(parseCount(text)).toBe(expected);
  });

  it('makes sense of everything on the way to a number', () => {
    const steps = ['1', '1.', '1.2', '1.2M', '1,', '1,2', '1,23', '1,234'];
    expect(steps.map(parseCount)).toEqual([1, 1, 1, 1_200_000, 1, 1, 1, 1_234]);
  });

  it.each(['', '.', ',', 'lots', '-5', '1.2.3', '1.2.345', '1,2345,678', '5x', 'K', '1..5'])(
    'rejects "%s"',
    (text) => {
      expect(parseCount(text)).toBeNull();
    },
  );
});

describe('durations', () => {
  it.each([
    [0, '0:00'],
    [45, '0:45'],
    [754, '12:34'],
    [3_600, '1:00:00'],
    [6_732, '1:52:12'],
  ])('formats %i seconds as %s and reads it back', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
    expect(parseDuration(expected)).toBe(seconds);
  });

  it('takes a bare number as minutes', () => {
    expect(parseDuration(' 12 ')).toBe(720);
  });

  it.each(['', 'abc', '1:99', '1:2:3:4', '1:', ':30'])('rejects "%s"', (text) => {
    expect(parseDuration(text)).toBeNull();
  });
});

it('formats ages for the desktop and mobile sites', () => {
  expect(formatAgeCompact({ value: 11, unit: 'hour' })).toBe('11h ago');
  expect(formatAgeCompact({ value: 1, unit: 'month' })).toBe('1mo ago');
  expect([0, 1, 2].map((count) => plural(count, 'video'))).toEqual(['videos', 'video', 'videos']);
  expect(formatAgeLong({ value: 1, unit: 'month' })).toBe('1 month ago');
  expect(formatAgeLong({ value: 3, unit: 'day' })).toBe('3 days ago');
});

it('names familiar shapes and falls back to a decimal', () => {
  expect(formatAspectRatio(1920, 1080)).toBe('16:9');
  expect(formatAspectRatio(1366, 768)).toBe('16:9');
  expect(formatAspectRatio(1080, 1920)).toBe('9:16');
  expect(formatAspectRatio(1000, 617)).toBe('1.62:1');
  expect(formatAspectRatio(0, 10)).toBe('unknown');
});

it('formats file sizes', () => {
  expect([512, 48_200, 2_411_724, 52_428_800].map(formatBytes)).toEqual([
    '512 B',
    '47 KB',
    '2.3 MB',
    '50 MB',
  ]);
});

describe('formatSince', () => {
  const now = new Date(2026, 11, 22, 12).getTime();
  const MINUTE = 60_000;

  it.each([
    [0, 'just now'],
    [59_000, 'just now'],
    [MINUTE, '1 minute ago'],
    [59 * MINUTE, '59 minutes ago'],
    [60 * MINUTE, '1 hour ago'],
    [24 * 60 * MINUTE, 'yesterday'],
    [3.5 * 24 * 60 * MINUTE, '3 days ago'],
  ])('says how long ago %i ms is', (elapsed, text) => {
    expect(formatSince(now - elapsed, now)).toBe(text);
  });

  it('switches to a date after a month, and survives a clock that moved back', () => {
    expect(formatSince(new Date(2026, 2, 4).getTime(), now)).toBe('on March 4, 2026');
    expect(formatSince(now + 5 * MINUTE, now)).toBe('just now');
  });
});

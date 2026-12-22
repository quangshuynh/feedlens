import { describe, expect, it } from 'vitest';
import { isFlat, isMissing } from './draw';

/** RGBA samples from a list of colors. */
const samples = (...colors: [number, number, number][]) =>
  colors.flatMap(([red, green, blue]) => [red, green, blue, 255]);

const PHOTO = samples([20, 30, 40], [90, 60, 20], [200, 180, 150]);
const PLACEHOLDER = samples([39, 39, 39], [39, 39, 39], [39, 39, 39]);

describe('isFlat', () => {
  it('accepts one color with the noise that compression adds', () => {
    expect(isFlat(samples([100, 100, 100], [103, 98, 101]))).toBe(true);
  });

  it('notices a difference in any channel', () => {
    expect(isFlat(samples([100, 100, 100], [100, 100, 110]))).toBe(false);
  });

  it('ignores transparency', () => {
    expect(isFlat([10, 10, 10, 0, 10, 10, 10, 255])).toBe(true);
  });
});

describe('isMissing', () => {
  it('sees that a picture has arrived, even with slightly different colors', () => {
    expect(isMissing(samples([24, 28, 44], [80, 66, 25], [190, 185, 160]), PHOTO)).toBe(false);
  });

  it('sees an empty area where a picture belongs', () => {
    expect(isMissing(PLACEHOLDER, PHOTO)).toBe(true);
  });

  it('tells a picture of one color from an empty area', () => {
    const red = samples([200, 20, 20], [200, 20, 20], [200, 20, 20]);
    expect(isMissing(red, red)).toBe(false);
    expect(isMissing(PLACEHOLDER, red)).toBe(true);
  });
});

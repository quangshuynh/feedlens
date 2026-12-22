import { describe, expect, it } from 'vitest';
import { isFlat, isMissing } from './pictures';

type Color = [red: number, green: number, blue: number];

const pixels = (...colors: Color[]) => colors.flatMap((color) => [...color, 255]);
/** A picture whose parts have one color each. */
const picture = (...colors: Color[]) => colors.map((color) => pixels(color, color));

const PHOTO = picture([20, 30, 40], [90, 60, 20], [200, 180, 150]);
const EMPTY = pixels([39, 39, 39], [39, 39, 39], [39, 39, 39]);

describe('isFlat', () => {
  it('accepts one color with the noise that compression adds', () => {
    expect(isFlat(pixels([100, 100, 100], [103, 98, 101]))).toBe(true);
  });

  it('notices a difference in any channel', () => {
    expect(isFlat(pixels([100, 100, 100], [100, 100, 110]))).toBe(false);
  });

  it('ignores transparency', () => {
    expect(isFlat([10, 10, 10, 0, 10, 10, 10, 255])).toBe(true);
  });
});

describe('isMissing', () => {
  it('sees that a picture has arrived, even with slightly different colors', () => {
    expect(isMissing(pixels([24, 28, 44], [80, 66, 25], [190, 185, 160]), PHOTO)).toBe(false);
  });

  it('sees an empty area where a picture belongs', () => {
    expect(isMissing(EMPTY, PHOTO)).toBe(true);
    // As a whole, this one is as gray as the empty area.
    expect(isMissing(EMPTY, picture([19, 19, 19], [59, 59, 59]))).toBe(true);
  });

  it('tells a picture of one color from an empty area', () => {
    const red: Color = [200, 20, 20];
    expect(isMissing(pixels(red, red, red), picture(red, red))).toBe(false);
    expect(isMissing(EMPTY, picture(red, red))).toBe(true);
  });

  it('accepts details that disappear when a picture gets smaller', () => {
    const lines = pixels([0, 0, 0], [255, 255, 255], [0, 0, 0], [255, 255, 255]);
    const gray: Color = [128, 128, 128];
    expect(isMissing(pixels(gray, gray), [lines, lines])).toBe(false);

    const paper: Color[] = Array.from({ length: 19 }, () => [240, 240, 240]);
    const speck = pixels(...paper, [20, 20, 20]);
    expect(isMissing(pixels(...paper), [pixels(...paper), speck])).toBe(false);
  });

  it('judges a transparent picture by what is solid in it', () => {
    const white = pixels([255, 255, 255], [255, 255, 255], [255, 255, 255]);
    // Browsers report transparent pixels as black.
    const clear = [0, 0, 0, 0];
    expect(isMissing(white, [[...clear, ...clear, ...clear]])).toBe(false);

    const logo = [[...clear, 20, 20, 20, 255, ...clear]];
    expect(isMissing(pixels([255, 255, 255], [20, 20, 20], [255, 255, 255]), logo)).toBe(false);
    expect(isMissing(white, logo)).toBe(true);
  });

  it('leaves translucent pictures alone, because they mix with what is behind them', () => {
    const glass = [[0, 0, 0, 128, 0, 0, 0, 128]];
    expect(isMissing(pixels([127, 127, 127], [127, 127, 127]), glass)).toBe(false);
  });
});

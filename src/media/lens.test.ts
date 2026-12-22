import { describe, expect, it } from 'vitest';
import {
  applyLens,
  averageColor,
  blurPixels,
  contrastRatio,
  isLensActive,
  lensMatrix,
  NO_LENS,
  toFilterMatrix,
  type LensMode,
  type Rgb,
} from './lens';

function solid(...colors: Rgb[]) {
  const data = new Uint8ClampedArray(colors.flatMap((color) => [...color, 255]));
  return { data, width: colors.length, height: 1 };
}

function look(mode: LensMode, color: Rgb, threshold = 0.5): number[] {
  const pixels = solid(color);
  applyLens(pixels, { mode, threshold, blur: 0 });
  return [...pixels.data];
}

describe('applyLens', () => {
  it('leaves neutral colours neutral in every vision simulation', () => {
    for (const mode of ['protanopia', 'deuteranopia', 'tritanopia'] as const) {
      for (const level of [0, 64, 128, 200, 255]) {
        const [red, green, blue, alpha] = look(mode, [level, level, level]);
        expect(Math.abs(red! - level)).toBeLessThanOrEqual(1);
        expect(Math.abs(green! - level)).toBeLessThanOrEqual(1);
        expect(Math.abs(blue! - level)).toBeLessThanOrEqual(1);
        expect(alpha).toBe(255);
      }
    }
  });

  it('brings red and green closer together for red-green deficiencies', () => {
    const distance = (mode: LensMode) => {
      const [red, green] = [look(mode, [200, 40, 40]), look(mode, [40, 140, 40])];
      return Math.abs(red[0]! - red[1]! - (green[0]! - green[1]!));
    };
    expect(distance('deuteranopia')).toBeLessThan(distance('none') * 0.5);
    expect(distance('protanopia')).toBeLessThan(distance('none') * 0.5);
  });

  it('weights grayscale by perceived brightness', () => {
    const [green] = look('grayscale', [0, 255, 0]);
    const [blue] = look('grayscale', [0, 0, 255]);
    expect(green).toBe(220);
    expect(blue).toBe(76);
  });

  it('splits two-tone at the chosen threshold', () => {
    expect(look('twotone', [120, 120, 120], 0.5)[0]).toBe(0);
    expect(look('twotone', [120, 120, 120], 0.4)[0]).toBe(255);
  });

  it('reduces a value map to five evenly spaced tones', () => {
    const tones = new Set<number>();
    for (let level = 0; level <= 255; level += 1) {
      tones.add(look('values', [level, level, level])[0]!);
    }
    expect([...tones].sort((a, b) => a - b)).toEqual([0, 64, 128, 191, 255]);
  });
});

describe('blurPixels', () => {
  it('spreads an edge while keeping overall brightness', () => {
    const pixels = solid(
      ...Array.from({ length: 40 }, (_, x): Rgb => (x < 20 ? [0, 0, 0] : [255, 255, 255])),
    );
    blurPixels(pixels, 4);
    const row = Array.from({ length: 40 }, (_, x) => pixels.data[x * 4]!);
    expect(row[0]).toBe(0);
    expect(row[39]).toBe(255);
    expect(row[19]).toBeGreaterThan(60);
    expect(row[19]).toBeLessThan(200);
    expect(row).toEqual([...row].sort((a, b) => a - b));
  });

  it('does nothing below one pixel', () => {
    const pixels = solid([0, 0, 0], [255, 255, 255]);
    blurPixels(pixels, 0.2);
    expect([...pixels.data]).toEqual([0, 0, 0, 255, 255, 255, 255, 255]);
  });
});

describe('contrast', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBe(1);
    expect(contrastRatio([118, 118, 118], [255, 255, 255])).toBeCloseTo(4.54, 2);
  });

  it('averages a small area and stays inside the image', () => {
    const pixels = solid([0, 0, 0], [30, 60, 90], [60, 120, 180]);
    expect(averageColor(pixels, 1, 0, 1)).toEqual([30, 60, 90]);
    expect(averageColor(pixels, 0, 0, 1)).toEqual([15, 30, 45]);
  });
});

it('describes itself for the live SVG filter', () => {
  expect(isLensActive(NO_LENS)).toBe(false);
  expect(isLensActive({ ...NO_LENS, blur: 2 })).toBe(true);
  expect(toFilterMatrix(lensMatrix('grayscale')!).split(' ')).toHaveLength(20);
});

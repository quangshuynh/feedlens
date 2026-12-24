import { describe, expect, it } from 'vitest';
import { imageSize, maxPixels } from './size';

const device = (userAgent: string, maxTouchPoints: number) => ({ userAgent, maxTouchPoints });

describe('maxPixels', () => {
  const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0';
  const mac =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15';
  const android = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/143.0 Mobile';

  it('is smaller on an iPhone, and on an iPad that calls itself a Mac', () => {
    expect(maxPixels(device(iphone, 5))).toBe(16_000_000);
    expect(maxPixels(device(mac, 5))).toBe(16_000_000);
  });

  it('is not reduced on other computers with a touch screen', () => {
    for (const other of [device(mac, 0), device(windows, 10), device(android, 5)]) {
      expect(maxPixels(other)).toBe(100_000_000);
    }
  });
});

describe('imageSize', () => {
  it('is the asked size as long as the browser can draw it', () => {
    expect(imageSize(1440, 900, 2, 16_000_000)).toEqual({
      scale: 2,
      width: 2880,
      height: 1800,
      reduced: false,
    });
  });

  it('is the largest size below the limit otherwise', () => {
    const size = imageSize(1425, 3600, 2, 16_000_000);
    expect(size).toEqual({ scale: 1.7, width: 2422, height: 6120, reduced: true });
    expect(size.width * size.height).toBeLessThan(16_000_000);
  });

  it('never gets too small to read', () => {
    expect(imageSize(5000, 50_000, 1, 16_000_000).scale).toBe(0.5);
  });
});

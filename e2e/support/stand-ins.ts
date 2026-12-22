import type { Page } from '@playwright/test';
import { png, type Rgb } from './images';

const FIELD: Rgb = [126, 134, 142];
const FRAME: Rgb = [214, 218, 222];
const [WIDTH, HEIGHT] = [1280, 720];
const EDGE = 32;

/** A plain picture with a frame, which shows when its edges are cut off or badly rounded. */
const picture = png('stand-in.png', [WIDTH, HEIGHT], (x, y) =>
  Math.min(x, y, WIDTH - 1 - x, HEIGHT - 1 - y) < EDGE ? FRAME : FIELD,
);

/**
 * Shows the plain picture instead of the sample artwork. These tests are about the layout, and
 * plain pictures keep the saved screenshots small and independent of the artwork.
 */
export async function useStandIns(page: Page): Promise<void> {
  await page.route('**/assets/*.webp', (route) =>
    route.fulfill({ contentType: picture.mimeType, body: picture.buffer }),
  );
}

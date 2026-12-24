import { readFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import type { Page } from '@playwright/test';

export interface TestFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export type Rgb = readonly [number, number, number];
/** The fourth value is the opacity, from 0 to 255. */
type Color = Rgb | readonly [...Rgb, number];

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([size, body, checksum]);
}

/** Draws a PNG from a function, so tests can have any size and color without stored files. */
export function png(
  name: string,
  [width, height]: readonly [number, number],
  colorAt: Color | ((x: number, y: number) => Color),
): TestFile {
  const rows = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue, opacity = 255] =
        typeof colorAt === 'function' ? colorAt(x, y) : colorAt;
      rows.set([red, green, blue, opacity], y * (width * 4 + 1) + 1 + x * 4);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const buffer = Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  return { name, mimeType: 'image/png', buffer };
}

export const RED: Rgb = [214, 48, 40];
export const BLUE: Rgb = [38, 92, 214];
export const BLACK: Rgb = [0, 0, 0];
export const WHITE: Rgb = [255, 255, 255];

/** A sharp 1280 × 720 thumbnail in one color. */
export const thumbnail = (name: string, color: Rgb = RED): TestFile =>
  png(`${name}.png`, [1280, 720], color);

/** A picture with nothing but a thin ring, like many logos have. */
export const ring = (name: string): TestFile =>
  png(`${name}.png`, [400, 400], (x, y) => {
    const distance = Math.hypot(x - 200, y - 200);
    return distance > 170 && distance < 195 ? BLUE : [0, 0, 0, 0];
  });

/** Makes opening an image take as long as a very large one does on a slow computer. */
export async function slowDownImages(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const decode = window.createImageBitmap.bind(window);
    window.createImageBitmap = async (image: ImageBitmapSource) => {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      return decode(image);
    };
  });
}

const MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  avif: 'image/avif',
  webp: 'image/webp',
};

/** Reads a stored file, for the formats that Node cannot write by itself. */
export function fixture(name: string): TestFile {
  const extension = name.split('.').pop() ?? '';
  return {
    name,
    mimeType: MIME_TYPES[extension] ?? 'application/octet-stream',
    buffer: readFileSync(new URL(`../fixtures/${name}`, import.meta.url)),
  };
}

/** Real artwork, for tests that depend on what a picture looks like. */
export const sampleArt = (path: string): TestFile => ({
  name: path.split('/').pop() ?? path,
  mimeType: 'image/webp',
  buffer: readFileSync(new URL(`../../src/samples/art/${path}`, import.meta.url)),
});

export interface Comparison {
  /** Average distance between the two pictures, from 0 to 255. */
  mean: number;
  /** Share of the picture that is clearly different, from 0 to 1. */
  off: number;
}

/**
 * Compares two pictures of the same thing at different sizes. Averaging blocks of 16 pixels
 * ignores how text is smoothed, and still notices anything that moved or changed color.
 */
export function compareImages(page: Page, shown: Buffer, exported: Buffer): Promise<Comparison> {
  return page.evaluate(
    async ([first, second]) => {
      const load = async (data: string) => {
        const response = await fetch(`data:image/png;base64,${data}`);
        return createImageBitmap(await response.blob());
      };
      const [a, b] = [await load(first), await load(second)];
      const { width, height } = a;
      const pixels = (image: ImageBitmap) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No canvas');
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, width, height);
        return context.getImageData(0, 0, width, height).data;
      };
      const [left, right] = [pixels(a), pixels(b)];
      const size = 16;
      let total = 0;
      let off = 0;
      let blocks = 0;
      for (let top = 0; top + size <= height; top += size) {
        for (let start = 0; start + size <= width; start += size) {
          const sums = [0, 0, 0];
          for (let y = top; y < top + size; y += 1) {
            for (let x = start; x < start + size; x += 1) {
              for (let channel = 0; channel < 3; channel += 1) {
                const at = (y * width + x) * 4 + channel;
                sums[channel] = (sums[channel] ?? 0) + (left[at] ?? 0) - (right[at] ?? 0);
              }
            }
          }
          const distance = Math.max(...sums.map(Math.abs)) / (size * size);
          total += distance;
          if (distance > 40) off += 1;
          blocks += 1;
        }
      }
      return { mean: total / blocks, off: off / blocks };
    },
    [shown.toString('base64'), exported.toString('base64')] as const,
  );
}

type Box = Record<'x' | 'y' | 'width' | 'height', number>;

/** Reads the part of a picture that shows `inner`, when the whole picture shows `outer`. */
function redIn(
  page: Page,
  picture: Buffer,
  inner: Box,
  outer: Box,
): Promise<{ values: number[]; columns: number }> {
  return page.evaluate(
    async ([data, part, whole]) => {
      const response = await fetch(`data:image/png;base64,${data}`);
      const image = await createImageBitmap(await response.blob());
      const [across, down] = [image.width / whole.width, image.height / whole.height];
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(part.width * across);
      canvas.height = Math.round(part.height * down);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No canvas');
      const [x, y] = [(whole.x - part.x) * across, (whole.y - part.y) * down];
      context.drawImage(image, Math.round(x), Math.round(y));
      const { data: pixels, width } = context.getImageData(0, 0, canvas.width, canvas.height);
      return { values: Array.from(pixels).filter((_, at) => at % 4 === 0), columns: width };
    },
    [picture.toString('base64'), inner, outer] as const,
  );
}

/** Where the text in a part of a picture ends, as a share of the width of that part. */
export async function endOfText(page: Page, picture: Buffer, inner: Box, outer: Box) {
  const { values, columns } = await redIn(page, picture, inner, outer);
  // The first pixel is the background.
  const isText = (value: number) => Math.abs(value - (values[0] ?? 0)) > 80;
  const ends = values.map((value, at) => (isText(value) ? at % columns : 0));
  return ends.reduce((last, end) => Math.max(last, end)) / columns;
}

/** The difference between the darkest and the brightest pixel in a part of a picture. */
export async function contrastIn(page: Page, picture: Buffer, inner: Box, outer: Box) {
  const { values } = await redIn(page, picture, inner, outer);
  const [darkest, brightest] = [Math.min, Math.max].map((choose) =>
    values.reduce((found, value) => choose(found, value)),
  );
  return (brightest ?? 0) - (darkest ?? 0);
}

/** The size, average color and strongest color of a picture, or of its lowest part. */
export function inspectImage(
  page: Page,
  { buffer, mimeType }: Pick<TestFile, 'buffer' | 'mimeType'>,
  lowest = 1,
): Promise<{ width: number; height: number; average: Rgb; saturation: number }> {
  return page.evaluate(
    async ([data, type, part]) => {
      const response = await fetch(`data:${type};base64,${data}`);
      const image = await createImageBitmap(await response.blob());
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No canvas');
      context.drawImage(image, 0, 0);
      const rows = Math.max(1, Math.round(image.height * part));
      const pixels = context.getImageData(0, image.height - rows, image.width, rows).data;
      const sums: [number, number, number] = [0, 0, 0];
      let saturation = 0;
      for (let at = 0; at < pixels.length; at += 4) {
        const [r = 0, g = 0, b = 0] = pixels.subarray(at, at + 3);
        sums[0] += r;
        sums[1] += g;
        sums[2] += b;
        saturation = Math.max(saturation, Math.max(r, g, b) - Math.min(r, g, b));
      }
      const count = pixels.length / 4;
      return {
        width: image.width,
        height: image.height,
        average: [sums[0] / count, sums[1] / count, sums[2] / count] as const,
        saturation,
      };
    },
    [buffer.toString('base64'), mimeType, lowest] as const,
  );
}

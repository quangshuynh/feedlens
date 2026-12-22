import { formatBytes } from '@/core/format';
import { createId } from '@/core/ids';
import type { Asset, Thumbnail } from '@/core/types';

export const ACCEPTED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/avif',
] as const;
export const IMAGE_ACCEPT = ACCEPTED_IMAGE_TYPES.join(',');

/** Images beyond these limits risk crashing the tab. */
export const MAX_IMAGE_BYTES = 100 * 1024 ** 2;
const MAX_IMAGE_PIXELS = 100_000_000;

/**
 * Previews never need more than this. Larger images are stored as a smaller copy, which keeps
 * the interface fast and project files portable. The creator's own file is never changed.
 */
export const THUMBNAIL_STORED_WIDTH = 1920;
export const AVATAR_STORED_WIDTH = 512;
const KEEP_ORIGINAL_BYTES = 1.5 * 1024 ** 2;

export class ImageError extends Error {
  override name = 'ImageError';
}

const matches = (bytes: Uint8Array, offset: number, signature: string) =>
  [...signature].every((character, index) => bytes[offset + index] === character.charCodeAt(0));

/** Identifies an image from its first bytes, because names and reported types can be wrong. */
export function sniffImageType(bytes: Uint8Array): string | null {
  if (matches(bytes, 0, '\x89PNG\r\n\x1a\n')) return 'image/png';
  if (matches(bytes, 0, '\xff\xd8\xff')) return 'image/jpeg';
  if (matches(bytes, 0, 'RIFF') && matches(bytes, 8, 'WEBP')) return 'image/webp';
  if (matches(bytes, 0, 'GIF8')) return 'image/gif';
  if (matches(bytes, 0, 'BM')) return 'image/bmp';
  if (matches(bytes, 4, 'ftyp')) {
    const brands = String.fromCharCode(...bytes.subarray(8, 40));
    if (/avif|avis/.test(brands)) return 'image/avif';
    if (/hei[cxf]|mif1|msf1/.test(brands)) return 'image/heic';
  }
  return null;
}

function describeUnsupported(type: string | null, fileName: string): string {
  const known: Record<string, string> = {
    'image/gif': 'GIF',
    'image/bmp': 'BMP',
    'image/heic': 'HEIC',
  };
  const kind = (type && known[type]) || (/\.svg$/i.test(fileName) ? 'SVG' : null);
  return kind
    ? `${kind} files are not supported. Use a PNG, JPEG, WebP or AVIF image.`
    : `"${fileName}" is not an image FeedLens can read. Use a PNG, JPEG, WebP or AVIF image.`;
}

/** The id of an image follows from its contents, so the same image is stored only once. */
export async function contentId(data: ArrayBuffer): Promise<string> {
  // Hashing needs a secure context, which a development server on a local network is not.
  if (!globalThis.crypto?.subtle) return createId();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(digest.subarray(0, 20), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function canvasOf(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new ImageError('This browser could not process the image.');
  context.imageSmoothingQuality = 'high';
  return [canvas, context];
}

/** Halves repeatedly before the final step, which avoids the shimmer of one large reduction. */
function resize(source: ImageBitmap, width: number, height: number): HTMLCanvasElement {
  let current: CanvasImageSource = source;
  let currentWidth = source.width;
  let currentHeight = source.height;
  while (currentWidth > width * 2) {
    const nextWidth = Math.round(currentWidth / 2);
    const nextHeight = Math.round(currentHeight / 2);
    const [step, context] = canvasOf(nextWidth, nextHeight);
    context.drawImage(current, 0, 0, nextWidth, nextHeight);
    [current, currentWidth, currentHeight] = [step, nextWidth, nextHeight];
  }
  const [result, context] = canvasOf(width, height);
  context.drawImage(current, 0, 0, width, height);
  return result;
}

function encode(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function encodePreview(canvas: HTMLCanvasElement, original: string): Promise<Blob> {
  // Browsers that cannot write WebP silently return PNG, which is far larger for photos.
  const webp = await encode(canvas, 'image/webp', 0.92);
  if (webp?.type === 'image/webp') return webp;
  const fallback = await encode(
    canvas,
    original === 'image/jpeg' ? 'image/jpeg' : 'image/png',
    0.92,
  );
  if (!fallback) throw new ImageError('This browser could not process the image.');
  return fallback;
}

/** Whether an image from a project file opens in this browser and is safe to use. */
export async function canShow({ data, mime }: Asset): Promise<boolean> {
  try {
    const bitmap = await createImageBitmap(new Blob([data], { type: mime }));
    const safe = bitmap.width * bitmap.height <= MAX_IMAGE_PIXELS;
    bitmap.close();
    return safe;
  } catch {
    return false;
  }
}

async function readHeader(file: File): Promise<Uint8Array> {
  try {
    return new Uint8Array(await file.slice(0, 64).arrayBuffer());
  } catch {
    throw new ImageError(
      `"${file.name}" could not be read. It may have been moved or deleted since you chose it.`,
    );
  }
}

export interface IngestedImage {
  asset: Asset;
  original: Omit<Thumbnail, 'ref'>;
}

/** Validates, decodes and prepares an image file for storage. Rejects with an `ImageError`. */
export async function ingestImage(
  file: File,
  storedWidth: number = THUMBNAIL_STORED_WIDTH,
): Promise<IngestedImage> {
  if (file.size === 0) throw new ImageError(`"${file.name}" is empty.`);
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ImageError(
      `"${file.name}" is ${formatBytes(file.size)}. The largest image FeedLens can open is 100 MB.`,
    );
  }

  const type = sniffImageType(await readHeader(file));
  if (!type || !(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(type)) {
    throw new ImageError(describeUnsupported(type, file.name));
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(new Blob([file], { type }));
  } catch {
    throw new ImageError(
      type === 'image/avif'
        ? 'This browser cannot open that AVIF image. Convert it to PNG or JPEG and try again.'
        : `"${file.name}" looks damaged and could not be opened.`,
    );
  }

  try {
    const { width, height } = bitmap;
    if (width * height > MAX_IMAGE_PIXELS) {
      throw new ImageError(
        `"${file.name}" is ${width} × ${height}, which is too large to open safely. Try 3840 × 2160.`,
      );
    }

    let stored: Blob = new Blob([file], { type });
    let [assetWidth, assetHeight] = [width, height];
    if (width > storedWidth || file.size > KEEP_ORIGINAL_BYTES) {
      const scale = Math.min(1, storedWidth / width);
      assetWidth = Math.max(1, Math.round(width * scale));
      assetHeight = Math.max(1, Math.round(height * scale));
      stored = await encodePreview(resize(bitmap, assetWidth, assetHeight), type);
    }

    const data = await stored.arrayBuffer();
    return {
      asset: {
        id: await contentId(data),
        name: file.name,
        mime: stored.type,
        width: assetWidth,
        height: assetHeight,
        data,
      },
      original: { fileName: file.name, mime: type, bytes: file.size, width, height },
    };
  } finally {
    bitmap.close();
  }
}

/** Collects image files from a paste or drop, ignoring any text that came with them. */
export function imageFilesFrom(transfer: DataTransfer | null): File[] {
  if (!transfer) return [];
  const files = [...transfer.files];
  // A pasted screenshot has no extension or useful name of its own.
  return files
    .filter((file) => file.type.startsWith('image/') || /\.(png|jpe?g|webp|avif)$/i.test(file.name))
    .map((file) =>
      file.name && file.name !== 'image.png'
        ? file
        : new File([file], 'Pasted image.png', { type: file.type }),
    );
}

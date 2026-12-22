import { vi } from 'vitest';
import type { Asset, Thumbnail } from '@/core/types';

/** jsdom cannot make addresses for blobs. Any distinct text will do. */
export function stubObjectUrls(): void {
  let count = 0;
  URL.createObjectURL = vi.fn(() => `blob:test-${(count += 1)}`);
  URL.revokeObjectURL = vi.fn();
}

export const imageFile = (name: string) => new File([name], name, { type: 'image/png' });

export const testAsset = (id: string, bytes = [1, 2, 3]): Asset => ({
  id,
  name: `${id}.png`,
  mime: 'image/png',
  width: 1280,
  height: 720,
  data: new Uint8Array(bytes).buffer,
});

export const testThumbnail = (id: string): Thumbnail => ({
  ref: `asset:${id}`,
  fileName: `${id}.png`,
  mime: 'image/png',
  bytes: 3,
  width: 1280,
  height: 720,
});

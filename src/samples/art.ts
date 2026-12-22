import type { ImageRef } from '@/core/types';

const PREFIX = 'sample:';

const files = import.meta.glob<string>('./art/**/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** The address of a bundled image, or null when a project refers to artwork that is gone. */
export function sampleUrl(ref: ImageRef): string | null {
  return files[`./art/${ref.slice(PREFIX.length)}.webp`] ?? null;
}

export const sampleRef = (key: string): ImageRef => `${PREFIX}${key}`;

import { formatAspectRatio, formatBytes } from './format';
import { countCharacters } from './text';
import type { Thumbnail } from './types';

/**
 * Limits published in YouTube Help, read on 22 December 2026:
 * https://support.google.com/youtube/answer/72431 (custom thumbnails)
 * https://support.google.com/youtube/answer/57407 (video titles)
 */
export const YOUTUBE_LIMITS = {
  titleCharacters: 100,
  thumbnailBytes: 50 * 1024 ** 2,
  thumbnailMinWidth: 640,
  recommendedWidth: 3840,
  recommendedHeight: 2160,
  aspectRatio: 16 / 9,
  uploadTypes: ['image/jpeg', 'image/png'],
} as const;

/** Below this width a thumbnail looks soft on high-density screens in the search results. */
const SHARP_WIDTH = 1280;

export interface Check {
  id: string;
  /** `problem` conflicts with a YouTube rule. `advice` is worth knowing, nothing more. */
  level: 'problem' | 'advice';
  message: string;
}

const TYPE_NAMES: Record<string, string> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/webp': 'WebP',
  'image/avif': 'AVIF',
};

export function formatImageType(mime: string): string {
  return TYPE_NAMES[mime] ?? (mime.replace(/^image\//, '').toUpperCase() || 'Unknown type');
}

export function checkThumbnail(thumbnail: Thumbnail): Check[] {
  const checks: Check[] = [];
  const { width, height, bytes, mime } = thumbnail;

  if (width < YOUTUBE_LIMITS.thumbnailMinWidth) {
    checks.push({
      id: 'thumbnail-too-narrow',
      level: 'problem',
      message: `YouTube needs thumbnails at least ${YOUTUBE_LIMITS.thumbnailMinWidth} pixels wide. This one is ${width}.`,
    });
  } else if (width < SHARP_WIDTH) {
    checks.push({
      id: 'thumbnail-soft',
      level: 'advice',
      message: `At ${width} pixels wide this can look soft on high-density screens. YouTube recommends 3840 × 2160.`,
    });
  }

  const ratio = width / height;
  if (Math.abs(ratio - YOUTUBE_LIMITS.aspectRatio) / YOUTUBE_LIMITS.aspectRatio > 0.01) {
    checks.push({
      id: 'thumbnail-ratio',
      level: 'problem',
      message: `The shape is ${formatAspectRatio(width, height)}, not 16:9, so it will show with bars at the ${ratio > YOUTUBE_LIMITS.aspectRatio ? 'top and bottom' : 'sides'}.`,
    });
  }

  if (bytes > YOUTUBE_LIMITS.thumbnailBytes) {
    checks.push({
      id: 'thumbnail-bytes',
      level: 'problem',
      message: `This file is ${formatBytes(bytes)}. YouTube accepts thumbnails up to 50 MB.`,
    });
  }

  if (!(YOUTUBE_LIMITS.uploadTypes as readonly string[]).includes(mime)) {
    checks.push({
      id: 'thumbnail-type',
      level: 'advice',
      message: `YouTube lists JPG and PNG as supported formats. Export this ${formatImageType(mime)} as one of those before you upload it.`,
    });
  }

  return checks;
}

export function checkTitle(title: string): Check[] {
  const checks: Check[] = [];
  const trimmed = title.trim();
  if (!trimmed) {
    return [{ id: 'title-empty', level: 'advice', message: 'Add a title to see how it wraps.' }];
  }

  const characters = countCharacters(title);
  if (characters > YOUTUBE_LIMITS.titleCharacters) {
    checks.push({
      id: 'title-too-long',
      level: 'problem',
      message: `YouTube titles stop at 100 characters. This one is ${characters - YOUTUBE_LIMITS.titleCharacters} over.`,
    });
  } else if (title.length > YOUTUBE_LIMITS.titleCharacters) {
    checks.push({
      id: 'title-emoji-length',
      level: 'advice',
      message: 'Emoji can count as more than one character, so YouTube may see this as over 100.',
    });
  }

  if (/[<>]/.test(title)) {
    checks.push({
      id: 'title-brackets',
      level: 'problem',
      message: 'YouTube does not accept the characters < and > in titles.',
    });
  }

  if (title !== trimmed || /\s{2,}/.test(trimmed)) {
    checks.push({
      id: 'title-spaces',
      level: 'advice',
      message: 'There are extra spaces in this title.',
    });
  }

  return checks;
}

import type { VideoStats } from '@/core/types';

/** `<category>/<slug>`, matching `src/samples/art/<category>/<slug>.webp`. */
export type SampleArtKey = `${string}/${string}`;

export interface SampleChannel {
  name: string;
  verified: boolean;
}

/** A fictional video. The channel key matches `src/samples/art/avatars/<key>.webp`. */
export interface SampleVideo extends VideoStats {
  key: SampleArtKey;
  title: string;
  channel: string;
}

export interface SampleCollection {
  id: string;
  name: string;
  /** One line that helps a creator decide whether this set suits their video. */
  summary: string;
  videos: SampleVideo[];
}

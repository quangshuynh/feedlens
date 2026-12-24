import type { Device, Surface, VideoAge, YouTubeTheme } from '@/core/types';

/** A video as the simulation draws it, with images already resolved to addresses. */
export interface FeedItem {
  id: string;
  /** True for the creator's own video. */
  own: boolean;
  title: string;
  channelName: string;
  verified: boolean;
  avatarUrl: string | null;
  thumbnailUrl: string | null;
  durationSeconds: number;
  views: number;
  age: VideoAge;
}

export interface SimulatedChannel {
  name: string;
  verified: boolean;
  avatarUrl: string | null;
  subscribers: number;
}

/** A channel listed among the viewer's subscriptions. */
export interface SubscribedChannel {
  name: string;
  avatarUrl: string | null;
}

export interface SimulationProps {
  surface: Surface;
  device: Device;
  theme: YouTubeTheme;
  /** The simulated window width. */
  viewport: number;
  /** Videos in the order they appear, including the creator's own. */
  items: readonly FeedItem[];
  channel: SimulatedChannel;
  /** Channels the viewer follows. Taken from the feed when left out. */
  subscriptions?: readonly SubscribedChannel[];
  searchQuery?: string;
  /** A still for the player on the watch page. */
  nowPlayingUrl?: string | null;
  hideTitles?: boolean;
  hideThumbnails?: boolean;
}

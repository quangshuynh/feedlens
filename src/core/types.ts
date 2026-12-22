/**
 * The FeedLens domain model.
 *
 * Everything here is plain, serialisable data. Images are never embedded: they are referenced
 * by `ImageRef` and resolved through the asset layer, which keeps undo snapshots cheap.
 */

/** Points at an uploaded image in local storage, or at artwork bundled with the app. */
export type ImageRef = `asset:${string}` | `sample:${string}`;

export type AgeUnit = 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

export interface VideoAge {
  value: number;
  unit: AgeUnit;
}

export interface VideoStats {
  durationSeconds: number;
  views: number;
  age: VideoAge;
}

export interface Channel {
  name: string;
  verified: boolean;
  avatar: ImageRef | null;
}

/** The creator's own channel, which also appears in page headers. */
export interface OwnChannel extends Channel {
  subscribers: number;
}

export interface Thumbnail {
  ref: ImageRef;
  /** Details of the original file the creator picked, not of the stored preview copy. */
  fileName: string;
  mime: string;
  bytes: number;
  width: number;
  height: number;
}

/** One thumbnail and title pairing the creator is considering. */
export interface Variation {
  id: string;
  name: string;
  title: string;
  thumbnail: Thumbnail | null;
}

/** A video that appears around the creator's own: a competitor or an earlier upload. */
export interface ListedVideo extends VideoStats {
  id: string;
  title: string;
  channel: Channel;
  thumbnail: ImageRef | null;
  /** Set when the entry was imported from a public YouTube URL. */
  sourceUrl?: string;
}

/** An ordered set of surrounding videos and the slot the creator's video occupies in it. */
export interface VideoList {
  videos: ListedVideo[];
  position: number;
}

export type ListKey = 'competitors' | 'uploads';

/** Everything that undo and redo apply to. */
export interface ProjectDoc {
  channel: OwnChannel;
  stats: VideoStats;
  variations: Variation[];
  /** Other channels' videos, used by every surface except the channel page. */
  competitors: VideoList;
  /** The creator's earlier uploads, used by the channel page. */
  uploads: VideoList;
}

export type Surface = 'home' | 'search' | 'suggested' | 'channel' | 'subscriptions';
export type Device = 'desktop' | 'mobile';
export type YouTubeTheme = 'light' | 'dark';

/** How the project is being looked at. Saved with the project, but not part of undo. */
export interface ProjectView {
  activeVariationId: string;
  surface: Surface;
  device: Device;
  youtubeTheme: YouTubeTheme;
  desktopWidth: number;
  mobileWidth: number;
  showMarker: boolean;
}

export type CompareBy = 'variations' | 'thumbnails' | 'titles' | 'combinations';
export type LabView = 'cards' | 'feed' | 'flip' | 'sizes' | 'titles';

export interface LabSettings {
  compareBy: CompareBy;
  view: LabView;
  showThumbnails: boolean;
  showTitles: boolean;
  /** The variation that supplies the shared title or thumbnail. */
  sharedVariationId: string | null;
}

export const PROJECT_SCHEMA_VERSION = 1;

export interface Project {
  schemaVersion: typeof PROJECT_SCHEMA_VERSION;
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  doc: ProjectDoc;
  view: ProjectView;
  lab: LabSettings;
}

/** A named, reusable set of surrounding videos. */
export interface Collection {
  id: string;
  name: string;
  videos: ListedVideo[];
  createdAt: number;
  updatedAt: number;
}

/** An image held in local storage. Bytes are kept as an ArrayBuffer for browser compatibility. */
export interface Asset {
  /** Content hash, so identical images are stored once. */
  id: string;
  name: string;
  mime: string;
  width: number;
  height: number;
  data: ArrayBuffer;
}

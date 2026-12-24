import { createId } from './ids';
import { clampPosition, OWN_VIDEO } from './feed';
import { createVariation, DEFAULT_CHANNEL, DEFAULT_LAB, DEFAULT_STATS } from './project';
import {
  PROJECT_SCHEMA_VERSION,
  type AgeUnit,
  type Channel,
  type Collection,
  type ImageRef,
  type LabSettings,
  type ListedVideo,
  type Project,
  type ProjectView,
  type Thumbnail,
  type Variation,
  type VideoAge,
  type VideoList,
  type VideoStats,
} from './types';
import { parseVideoId, watchUrl } from './youtubeUrl';

/**
 * Turns untrusted data (an imported file or an old local record) into a valid domain object.
 * Structure that cannot be interpreted throws; individual bad fields fall back to defaults, so
 * one damaged value does not cost someone their whole project.
 */
export class InvalidDataError extends Error {
  override name = 'InvalidDataError';
}

type Fields = Record<string, unknown>;

const LIMITS = { name: 200, title: 1_000, url: 500, variations: 200, videos: 500 } as const;

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fields(value: unknown): Fields {
  return isFields(value) ? value : {};
}

function text(value: unknown, fallback: string, limit: number): string {
  return typeof value === 'string' ? value.slice(0, limit) : fallback;
}

function number(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(Math.max(value, min), max)
    : fallback;
}

function whole(value: unknown, fallback: number, min: number, max: number): number {
  return Math.round(number(value, fallback, min, max));
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function identifier(value: unknown): string {
  return typeof value === 'string' && /^[\w-]{1,64}$/.test(value) ? value : createId();
}

export function isImageRef(value: unknown): value is ImageRef {
  return typeof value === 'string' && /^(asset|sample):[\w-]+(\/[\w-]+)*$/.test(value);
}

function imageRef(value: unknown): ImageRef | null {
  return isImageRef(value) ? value : null;
}

const AGE_UNITS: readonly AgeUnit[] = ['minute', 'hour', 'day', 'week', 'month', 'year'];

function age(value: unknown): VideoAge {
  const source = fields(value);
  return {
    value: whole(source.value, DEFAULT_STATS.age.value, 1, 999),
    unit: oneOf(source.unit, AGE_UNITS, DEFAULT_STATS.age.unit),
  };
}

function stats(value: unknown): VideoStats {
  const source = fields(value);
  return {
    durationSeconds: whole(source.durationSeconds, DEFAULT_STATS.durationSeconds, 0, 359_999),
    views: whole(source.views, DEFAULT_STATS.views, 0, 99_999_999_999),
    age: age(source.age),
  };
}

function channel(value: unknown, fallbackName: string): Channel {
  const source = fields(value);
  return {
    name: text(source.name, fallbackName, LIMITS.name),
    verified: flag(source.verified, false),
    avatar: imageRef(source.avatar),
  };
}

function thumbnail(value: unknown): Thumbnail | null {
  const source = fields(value);
  const ref = imageRef(source.ref);
  if (!ref) return null;
  return {
    ref,
    fileName: text(source.fileName, 'thumbnail', LIMITS.name),
    mime: text(source.mime, 'image/png', 50),
    bytes: whole(source.bytes, 0, 0, Number.MAX_SAFE_INTEGER),
    width: whole(source.width, 1280, 1, 100_000),
    height: whole(source.height, 720, 1, 100_000),
  };
}

function variation(value: unknown, previous: readonly Variation[]): Variation {
  const source = fields(value);
  const created = createVariation(previous);
  return {
    id: identifier(source.id),
    name: text(source.name, created.name, LIMITS.name) || created.name,
    title: text(source.title, '', LIMITS.title),
    thumbnail: thumbnail(source.thumbnail),
  };
}

export function normalizeListedVideo(value: unknown): ListedVideo {
  const source = fields(value);
  const videoId = parseVideoId(text(source.sourceUrl, '', LIMITS.url));
  return {
    id: identifier(source.id),
    title: text(source.title, 'Untitled video', LIMITS.title),
    channel: channel(source.channel, 'Another channel'),
    thumbnail: imageRef(source.thumbnail),
    ...stats(source),
    // Shown as a link to YouTube, so it must not lead anywhere else.
    ...(videoId ? { sourceUrl: watchUrl(videoId) } : {}),
  };
}

function withUniqueIds<T extends { id: string }>(items: T[], ...taken: string[]): T[] {
  const seen = new Set(taken);
  return items.map((item) => {
    const id = seen.has(item.id) ? createId() : item.id;
    seen.add(id);
    return id === item.id ? item : { ...item, id };
  });
}

function videos(value: unknown): ListedVideo[] {
  if (!Array.isArray(value)) return [];
  return withUniqueIds(value.slice(0, LIMITS.videos).map(normalizeListedVideo), OWN_VIDEO);
}

function videoList(value: unknown): VideoList {
  const source = fields(value);
  const list = videos(source.videos);
  return {
    videos: list,
    position: clampPosition(whole(source.position, 0, 0, 9_999), list.length),
  };
}

function view(value: unknown, variations: readonly Variation[]): ProjectView {
  const source = fields(value);
  const requested = text(source.activeVariationId, '', 64);
  const active = variations.find((item) => item.id === requested) ?? variations[0];
  return {
    activeVariationId: active?.id ?? '',
    surface: oneOf(
      source.surface,
      ['home', 'search', 'suggested', 'channel', 'subscriptions'],
      'home',
    ),
    device: oneOf(source.device, ['desktop', 'mobile'], 'desktop'),
    youtubeTheme: oneOf(source.youtubeTheme, ['light', 'dark'], 'light'),
    desktopWidth: whole(source.desktopWidth, 1440, 800, 3200),
    mobileWidth: whole(source.mobileWidth, 390, 320, 500),
    showMarker: flag(source.showMarker, true),
  };
}

function lab(value: unknown): LabSettings {
  const source = fields(value);
  return {
    compareBy: oneOf(
      source.compareBy,
      ['variations', 'thumbnails', 'titles', 'combinations'],
      DEFAULT_LAB.compareBy,
    ),
    view: oneOf(source.view, ['cards', 'feed', 'flip', 'sizes', 'titles'], DEFAULT_LAB.view),
    showThumbnails: flag(source.showThumbnails, true),
    showTitles: flag(source.showTitles, true),
    sharedVariationId:
      typeof source.sharedVariationId === 'string' ? source.sharedVariationId : null,
  };
}

export function normalizeProject(value: unknown): Project {
  if (!isFields(value) || !isFields(value.doc) || !Array.isArray(value.doc.variations)) {
    throw new InvalidDataError('This does not contain a FeedLens project.');
  }
  const version = value.schemaVersion;
  if (typeof version !== 'number' || version < 1) {
    throw new InvalidDataError('This project has no version, so it cannot be read safely.');
  }
  if (version > PROJECT_SCHEMA_VERSION) {
    throw new InvalidDataError(
      'This project was made with a newer version of FeedLens. Reload the page to update, then try again.',
    );
  }

  const { doc } = value;
  const listed = (value.doc.variations as unknown[]).slice(0, LIMITS.variations);
  const variations = withUniqueIds(
    listed.reduce<Variation[]>((all, item) => [...all, variation(item, all)], []),
  );
  if (variations.length === 0) variations.push(createVariation([]));

  const now = Date.now();
  const own = channel(doc.channel, DEFAULT_CHANNEL.name);
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: identifier(value.id),
    name: text(value.name, 'Untitled project', LIMITS.name).trim() || 'Untitled project',
    createdAt: number(value.createdAt, now, 0, now),
    updatedAt: number(value.updatedAt, now, 0, now),
    doc: {
      channel: {
        ...own,
        subscribers: whole(
          fields(doc.channel).subscribers,
          DEFAULT_CHANNEL.subscribers,
          0,
          9_999_999_999,
        ),
      },
      stats: stats(doc.stats),
      variations,
      competitors: videoList(doc.competitors),
      uploads: videoList(doc.uploads),
    },
    view: view(value.view, variations),
    lab: lab(value.lab),
  };
}

export function normalizeCollection(value: unknown): Collection {
  if (!isFields(value) || !Array.isArray(value.videos)) {
    throw new InvalidDataError('This does not contain a competitor collection.');
  }
  const now = Date.now();
  return {
    id: identifier(value.id),
    name: text(value.name, 'Untitled collection', LIMITS.name).trim() || 'Untitled collection',
    videos: videos(value.videos),
    createdAt: number(value.createdAt, now, 0, now),
    updatedAt: number(value.updatedAt, now, 0, now),
  };
}

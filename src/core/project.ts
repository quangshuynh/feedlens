import { createId } from './ids';
import { uniqueName } from './text';
import {
  PROJECT_SCHEMA_VERSION,
  type ImageRef,
  type LabSettings,
  type ListedVideo,
  type OwnChannel,
  type Project,
  type ProjectDoc,
  type ProjectView,
  type Thumbnail,
  type Variation,
  type VideoList,
  type VideoStats,
} from './types';

export const DEFAULT_CHANNEL: OwnChannel = {
  name: 'Your channel',
  verified: false,
  avatar: null,
  subscribers: 12_400,
};

export const DEFAULT_STATS: VideoStats = {
  durationSeconds: 12 * 60 + 34,
  views: 24_000,
  age: { value: 2, unit: 'hour' },
};

export const DEFAULT_LAB: LabSettings = {
  compareBy: 'variations',
  view: 'cards',
  showThumbnails: true,
  showTitles: true,
  sharedVariationId: null,
};

/** The next unused letter, so new variations read as A, B, C. */
export function nextVariationName(variations: readonly Variation[]): string {
  const taken = new Set(variations.map((variation) => variation.name.trim().toUpperCase()));
  for (let code = 65; code <= 90; code += 1) {
    const letter = String.fromCharCode(code);
    if (!taken.has(letter)) return letter;
  }
  return uniqueName(
    'Variation',
    variations.map((variation) => variation.name),
  );
}

export function createVariation(
  variations: readonly Variation[],
  fields: Partial<Omit<Variation, 'id'>> = {},
): Variation {
  return {
    id: createId(),
    name: nextVariationName(variations),
    title: '',
    thumbnail: null,
    ...fields,
  };
}

export function createListedVideo(fields: Partial<Omit<ListedVideo, 'id'>> = {}): ListedVideo {
  return {
    id: createId(),
    title: 'Untitled video',
    channel: { name: 'Another channel', verified: false, avatar: null },
    thumbnail: null,
    durationSeconds: 10 * 60,
    views: 100_000,
    age: { value: 1, unit: 'day' },
    ...fields,
  };
}

export interface NewProject {
  name: string;
  doc?: Partial<ProjectDoc>;
  view?: Partial<Omit<ProjectView, 'activeVariationId'>>;
}

export function createProject({ name, doc, view }: NewProject, now = Date.now()): Project {
  const variations = doc?.variations?.length ? doc.variations : [createVariation([])];
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: createId(),
    name,
    createdAt: now,
    updatedAt: now,
    doc: {
      channel: DEFAULT_CHANNEL,
      stats: DEFAULT_STATS,
      competitors: { videos: [], position: 0 },
      uploads: { videos: [], position: 0 },
      ...doc,
      variations,
    },
    view: {
      surface: 'home',
      device: 'desktop',
      youtubeTheme: 'light',
      desktopWidth: 1440,
      mobileWidth: 390,
      showMarker: true,
      ...view,
      activeVariationId: variations[0]?.id ?? '',
    },
    lab: DEFAULT_LAB,
  };
}

export function duplicateProject(
  project: Project,
  takenNames: readonly string[],
  now = Date.now(),
): Project {
  return {
    ...project,
    id: createId(),
    name: uniqueName(`${project.name} copy`, takenNames),
    createdAt: now,
    updatedAt: now,
  };
}

export function activeVariation(project: Project): Variation {
  const { variations } = project.doc;
  const active = variations.find((variation) => variation.id === project.view.activeVariationId);
  return active ?? (variations[0] as Variation);
}

/** The image that stands for a project in lists: the one on the stage, or the first there is. */
export function coverOf(project: Project): Thumbnail | null {
  const thumbnails = [activeVariation(project), ...project.doc.variations];
  return thumbnails.find(({ thumbnail }) => thumbnail)?.thumbnail ?? null;
}

export function duplicateVariation(doc: ProjectDoc, id: string): [ProjectDoc, Variation] | null {
  const index = doc.variations.findIndex((variation) => variation.id === id);
  const source = doc.variations[index];
  if (!source) return null;
  const copy = createVariation(doc.variations, {
    title: source.title,
    thumbnail: source.thumbnail,
  });
  return [{ ...doc, variations: doc.variations.toSpliced(index + 1, 0, copy) }, copy];
}

/** Removes a variation. A project always keeps at least one, so the last is reset instead. */
export function removeVariation(doc: ProjectDoc, id: string): ProjectDoc {
  const variations = doc.variations.filter((variation) => variation.id !== id);
  return { ...doc, variations: variations.length ? variations : [createVariation([])] };
}

export function updateVariation(
  doc: ProjectDoc,
  id: string,
  patch: Partial<Omit<Variation, 'id'>>,
): ProjectDoc {
  return {
    ...doc,
    variations: doc.variations.map((variation) =>
      variation.id === id ? { ...variation, ...patch } : variation,
    ),
  };
}

export function moveVariation(doc: ProjectDoc, from: number, to: number): ProjectDoc {
  const moved = doc.variations[from];
  if (!moved || to < 0 || to >= doc.variations.length) return doc;
  return { ...doc, variations: doc.variations.toSpliced(from, 1).toSpliced(to, 0, moved) };
}

/** Whether there is anything in the project worth keeping. */
export function isBlank({ doc }: Project): boolean {
  return (
    doc.variations.every((variation) => !variation.title.trim() && !variation.thumbnail) &&
    doc.uploads.videos.length === 0 &&
    doc.channel.avatar === null &&
    doc.channel.name === DEFAULT_CHANNEL.name
  );
}

export function thumbnailFromAsset(ref: ImageRef, original: Omit<Thumbnail, 'ref'>): Thumbnail {
  return { ref, ...original };
}

function videoRefs(video: ListedVideo): (ImageRef | null)[] {
  return [video.thumbnail, video.channel.avatar];
}

export function refsInVideos(videos: readonly ListedVideo[]): Set<ImageRef> {
  return new Set(videos.flatMap(videoRefs).filter((ref) => ref !== null));
}

export function refsInDoc(doc: ProjectDoc): Set<ImageRef> {
  const own = [doc.channel.avatar, ...doc.variations.map((variation) => variation.thumbnail?.ref)];
  return new Set([
    ...own.filter((ref): ref is ImageRef => Boolean(ref)),
    ...refsInVideos([...doc.competitors.videos, ...doc.uploads.videos]),
  ]);
}

export function assetIdOf(ref: ImageRef): string | null {
  return ref.startsWith('asset:') ? ref.slice('asset:'.length) : null;
}

export function assetIdsIn(refs: Iterable<ImageRef>): Set<string> {
  return new Set([...refs].map(assetIdOf).filter((id) => id !== null));
}

/** The images that a stored record mentions anywhere, even one too damaged to understand. */
export function assetIdsMentioned(record: unknown): string[] {
  return [...JSON.stringify(record).matchAll(/"asset:([\w-]+)"/g)].map(([, id]) => id as string);
}

/** Exchanges images throughout a document. */
export function replaceRefs(doc: ProjectDoc, replace: (ref: ImageRef) => ImageRef): ProjectDoc {
  const swap = (ref: ImageRef | null) => ref && replace(ref);
  const swapIn = (list: VideoList): VideoList => ({
    ...list,
    videos: list.videos.map((video) => ({
      ...video,
      thumbnail: swap(video.thumbnail),
      channel: { ...video.channel, avatar: swap(video.channel.avatar) },
    })),
  });
  return {
    ...doc,
    channel: { ...doc.channel, avatar: swap(doc.channel.avatar) },
    variations: doc.variations.map(({ thumbnail, ...variation }) => ({
      ...variation,
      thumbnail: thumbnail && { ...thumbnail, ref: replace(thumbnail.ref) },
    })),
    competitors: swapIn(doc.competitors),
    uploads: swapIn(doc.uploads),
  };
}

import {
  addVideos,
  moveSlot,
  OWN_VIDEO,
  removeVideo,
  shufflePosition,
  shuffleVideos,
  updateVideo,
} from '@/core/feed';
import {
  activeVariation,
  createListedVideo,
  createVariation,
  duplicateVariation,
  moveVariation,
  removeVariation,
  thumbnailFromAsset,
  updateVariation,
} from '@/core/project';
import { plural } from '@/core/format';
import { createId } from '@/core/ids';
import type {
  ImageRef,
  ListedVideo,
  ListKey,
  OwnChannel,
  Thumbnail,
  Variation,
  VideoList,
  VideoStats,
} from '@/core/types';
import { AVATAR_STORED_WIDTH, ImageError, ingestImage } from '@/media/ingest';
import { fetchPublicVideo, ImportError } from '@/media/youtubeImport';
import { toStorageError } from '@/storage';
import { listKeyFor } from './feed';
import { storeImage } from './images';
import { dismissNotice, explainWait, notify, notifyError } from './notices';
import { edit, holdProject, selectVideo, setView, undoEdit, useStudio } from './studio';

/**
 * Announces the edit that was just made, with an Undo button. The notice goes away with the next
 * edit, so its button can only ever undo the change it describes.
 */
function notifyUndoable(message: string): void {
  const step = useStudio.getState().history.past.at(-1);
  const id = notify(message, { label: 'Undo', run: undoEdit });
  const stop = useStudio.subscribe(({ history }) => {
    if (history.past.at(-1) === step) return;
    stop();
    dismissNotice(id);
  });
}

const describe = (error: unknown) =>
  error instanceof ImageError ? error.message : toStorageError(error).message;

/**
 * Runs an action that prepares images and then edits the project. The project stays open until
 * both are done, and a notice explains a longer wait.
 */
function withImages(count: number, action: () => Promise<void>): Promise<void> {
  const message = count === 1 ? 'Preparing the image' : `Preparing ${count} images`;
  return explainWait(message, holdProject(action()));
}

async function toThumbnail(file: File): Promise<Thumbnail> {
  const { asset, original } = await ingestImage(file);
  return thumbnailFromAsset(await storeImage(asset), original);
}

/** Prepares several images. Files that fail are reported, and the rest carry on. */
async function toThumbnails(files: readonly File[]): Promise<Thumbnail[]> {
  const thumbnails: Thumbnail[] = [];
  const problems = new Set<string>();
  for (const file of files) {
    try {
      thumbnails.push(await toThumbnail(file));
    } catch (error) {
      problems.add(describe(error));
    }
  }
  for (const problem of problems) notifyError(problem);
  return thumbnails;
}

/** Prepares a channel picture, or reports why that is not possible. */
async function toPicture(file: File): Promise<ImageRef | null> {
  try {
    const { asset } = await ingestImage(file, AVATAR_STORED_WIDTH);
    return await storeImage(asset);
  } catch (error) {
    notifyError(describe(error));
    return null;
  }
}

/* Variations */

/**
 * Adds dropped, pasted or chosen images. An empty variation is filled first. Everything else
 * becomes a new variation with the same title, so nothing is ever overwritten.
 */
export function addThumbnails(files: readonly File[]): Promise<void> {
  const shown = useStudio.getState().project?.view.activeVariationId;
  return withImages(files.length, async () => {
    const [first, ...rest] = await toThumbnails(files);
    const { project } = useStudio.getState();
    if (!first || !project) return;
    // The variation that was shown when the images were given, even if another one is by now.
    const target = project.doc.variations.find(({ id }) => id === shown);
    const active = target ?? activeVariation(project);
    const fills = !active.thumbnail;
    const added = fills ? rest : [first, ...rest];
    const count = added.length;

    edit(count > 1 ? 'Add variations' : 'Add thumbnail', (doc) => {
      let next = fills ? updateVariation(doc, active.id, { thumbnail: first }) : doc;
      for (const thumbnail of added) {
        const variation = createVariation(next.variations, { title: active.title, thumbnail });
        next = { ...next, variations: [...next.variations, variation] };
      }
      return next;
    });
    selectVideo(OWN_VIDEO);
    if (count === 0) return;
    const last = useStudio.getState().project?.doc.variations.at(-1);
    if (last && !fills) setView({ activeVariationId: last.id });
    notifyUndoable(
      count === 1 ? `Added as variation ${last?.name}.` : `Added ${count} variations.`,
    );
  });
}

export function replaceThumbnail(variationId: string, file: File): Promise<void> {
  return withImages(1, async () => {
    const [thumbnail] = await toThumbnails([file]);
    if (thumbnail)
      edit('Replace thumbnail', (doc) => updateVariation(doc, variationId, { thumbnail }));
  });
}

export function removeThumbnail(variationId: string): void {
  edit('Remove thumbnail', (doc) => updateVariation(doc, variationId, { thumbnail: null }));
}

export function setTitle(variationId: string, title: string): void {
  edit(
    'Change title',
    (doc) => updateVariation(doc, variationId, { title }),
    `title:${variationId}`,
  );
}

export function renameVariation(variationId: string, name: string): void {
  const trimmed = name.trim();
  if (trimmed)
    edit('Rename variation', (doc) => updateVariation(doc, variationId, { name: trimmed }));
}

/** Starts another variation with the same title, ready for a different thumbnail. */
export function addVariation(): void {
  const { project } = useStudio.getState();
  if (!project) return;
  const { title } = activeVariation(project);
  let added: Variation | undefined;
  edit('Add variation', (doc) => {
    added = createVariation(doc.variations, { title });
    return { ...doc, variations: [...doc.variations, added] };
  });
  if (added) setView({ activeVariationId: added.id });
  selectVideo(OWN_VIDEO);
}

export function copyVariation(variationId: string): void {
  let copy: Variation | undefined;
  edit('Duplicate variation', (doc) => {
    const result = duplicateVariation(doc, variationId);
    copy = result?.[1];
    return result?.[0] ?? doc;
  });
  if (copy) setView({ activeVariationId: copy.id });
}

/** Adds a mix found in the comparison lab, unless exactly that pair already exists. */
export function keepAsVariation({
  title,
  thumbnail,
}: Pick<Variation, 'title' | 'thumbnail'>): void {
  const { project } = useStudio.getState();
  const existing = project?.doc.variations.find(
    (item) => item.title === title && item.thumbnail?.ref === thumbnail?.ref,
  );
  if (existing) {
    notify(`That is already variation ${existing.name}.`);
    return;
  }
  let added: Variation | undefined;
  edit('Keep combination', (doc) => {
    added = createVariation(doc.variations, { title, thumbnail });
    return { ...doc, variations: [...doc.variations, added] };
  });
  if (added) notifyUndoable(`Kept as variation ${added.name}.`);
}

export function deleteVariation(variation: Variation): void {
  edit('Delete variation', (doc) => removeVariation(doc, variation.id));
  notifyUndoable(`Deleted variation ${variation.name}.`);
}

export function reorderVariations(from: number, to: number): void {
  if (from !== to) edit('Move variation', (doc) => moveVariation(doc, from, to));
}

/** Makes a variation the visible one and shows its details. */
export function showVariation(variationId: string): void {
  setView({ activeVariationId: variationId });
  selectVideo(OWN_VIDEO);
}

export function stepVariation(offset: 1 | -1): void {
  const { project } = useStudio.getState();
  if (!project) return;
  const { variations } = project.doc;
  const index = variations.findIndex(({ id }) => id === project.view.activeVariationId);
  const next = variations[(index + offset + variations.length) % variations.length];
  if (next) showVariation(next.id);
}

/* The creator's own video */

export function setChannel(patch: Partial<OwnChannel>): void {
  edit(
    'Change channel',
    (doc) => ({ ...doc, channel: { ...doc.channel, ...patch } }),
    `channel:${Object.keys(patch).join()}`,
  );
}

export function setChannelPicture(file: File): Promise<void> {
  return withImages(1, async () => {
    const avatar = await toPicture(file);
    if (avatar)
      edit('Change channel picture', (doc) => ({ ...doc, channel: { ...doc.channel, avatar } }));
  });
}

export function setStats(patch: Partial<VideoStats>): void {
  edit(
    'Change video details',
    (doc) => ({ ...doc, stats: { ...doc.stats, ...patch } }),
    `stats:${Object.keys(patch).join()}`,
  );
}

/* Surrounding videos */

/** The list that belongs to the page on the stage. */
const visibleList = (): ListKey => listKeyFor(useStudio.getState().project?.view.surface ?? 'home');

function editList(
  label: string,
  recipe: (list: VideoList) => VideoList,
  { key = visibleList(), mergeKey = null }: { key?: ListKey; mergeKey?: string | null } = {},
): void {
  edit(
    label,
    (doc) => {
      const list = recipe(doc[key]);
      return list === doc[key] ? doc : { ...doc, [key]: list };
    },
    mergeKey,
  );
}

export function moveInFeed(from: number, to: number): void {
  if (from !== to) editList('Move video', (list) => moveSlot(list, from, to));
}

export const shuffleOwnSlot = () => editList('Move your video', (list) => shufflePosition(list));
export const shuffleSurrounding = () => editList('Shuffle videos', (list) => shuffleVideos(list));

export function updateListed(
  id: string,
  patch: Partial<ListedVideo>,
  key: ListKey = visibleList(),
): void {
  editList('Change video', (list) => updateVideo(list, id, patch), {
    key,
    mergeKey: `video:${id}:${Object.keys(patch).join()}`,
  });
}

export function removeListed(id: string): void {
  editList('Remove video', (list) => removeVideo(list, id));
  if (useStudio.getState().selectedId === id) selectVideo(OWN_VIDEO);
  notifyUndoable('Removed the video from this feed.');
}

export function addBlankVideo(): void {
  const video = createListedVideo();
  editList('Add video', (list) => addVideos(list, [video]));
  selectVideo(video.id);
}

const withoutExtension = (fileName: string) => fileName.replace(/\.[^.]+$/, '');

/** Adds one video per image, titled after the file until someone types a better title. */
export function addVideosFromImages(files: readonly File[]): Promise<void> {
  const key = visibleList();
  return withImages(files.length, async () => {
    const thumbnails = await toThumbnails(files);
    if (thumbnails.length === 0) return;
    const videos = thumbnails.map(({ ref, fileName }) =>
      createListedVideo({ thumbnail: ref, title: withoutExtension(fileName) || 'Untitled video' }),
    );
    const label = videos.length === 1 ? 'Add video' : 'Add videos';
    editList(label, (list) => addVideos(list, videos), { key });
    const [first] = videos;
    if (first) selectVideo(first.id);
  });
}

export function replaceListedThumbnail(id: string, file: File): Promise<void> {
  const key = visibleList();
  return withImages(1, async () => {
    const [thumbnail] = await toThumbnails([file]);
    if (thumbnail) updateListed(id, { thumbnail: thumbnail.ref }, key);
  });
}

export function replaceListedPicture(id: string, file: File): Promise<void> {
  const key = visibleList();
  return withImages(1, async () => {
    const avatar = await toPicture(file);
    // Looked up afterwards, because the name may have been changed in the meantime.
    const { project } = useStudio.getState();
    const video = project?.doc[key].videos.find((item) => item.id === id);
    if (avatar && video) updateListed(id, { channel: { ...video.channel, avatar } }, key);
  });
}

/** Adds a saved or bundled set after the videos that are already there. */
export function addCollection(name: string, videos: readonly ListedVideo[]): void {
  // New ids, because the same collection can be added more than once.
  const copies = videos.map((video) => ({ ...video, id: createId() }));
  editList('Add collection', (list) => addVideos(list, copies));
  const { length } = videos;
  notifyUndoable(`Added ${length} ${plural(length, 'video')} from “${name}”.`);
}

/** Swaps the surrounding videos for a saved or bundled set. */
export function loadCollection(name: string, videos: readonly ListedVideo[]): void {
  editList('Load collection', (list) => ({
    videos: [...videos],
    position: Math.min(list.position, videos.length),
  }));
  selectVideo(OWN_VIDEO);
  notifyUndoable(`Loaded “${name}”.`);
}

export interface FailedImport {
  link: string;
  message: string;
}

/**
 * Adds public videos from their links, as one undoable step. Links that fail are returned with a
 * message made for people, and the others are still added.
 */
export async function importVideos(
  links: readonly string[],
  signal: AbortSignal,
): Promise<FailedImport[]> {
  const videos: ListedVideo[] = [];
  const failed: FailedImport[] = [];
  for (const link of links) {
    try {
      const { title, channelName, sourceUrl, image } = await fetchPublicVideo(link, signal);
      const thumbnail = image ? await toThumbnail(image) : null;
      videos.push(
        createListedVideo({
          title,
          channel: { name: channelName, verified: false, avatar: null },
          thumbnail: thumbnail?.ref ?? null,
          sourceUrl,
        }),
      );
    } catch (error) {
      if (signal.aborted) return [];
      failed.push({
        link,
        message: error instanceof ImportError ? error.message : describe(error),
      });
    }
  }
  const [first] = videos;
  if (first && !signal.aborted) {
    editList(videos.length === 1 ? 'Import video' : 'Import videos', (list) =>
      addVideos(list, videos),
    );
    selectVideo(first.id);
  }
  return failed;
}

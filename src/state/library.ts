import { create } from 'zustand';
import { createId } from '@/core/ids';
import {
  assetIdsIn,
  createProject,
  duplicateProject,
  refsInDoc,
  refsInVideos,
  replaceRefs,
} from '@/core/project';
import {
  fitsInProjectFile,
  MAX_PROJECT_FILE_BYTES,
  parseProjectFile,
  projectFileName,
  serializeProject,
} from '@/core/projectFile';
import { uniqueName } from '@/core/text';
import type { Collection, ImageRef, ListedVideo, Project, ProjectView } from '@/core/types';
import { InvalidDataError } from '@/core/normalize';
import { canShow, contentId } from '@/media/ingest';
import { SAMPLE_PROJECT_ID, sampleProject, starterDoc } from '@/samples';
import { getRepository, toStorageError } from '@/storage';
import { announceDeletion, flushSave, storeProject } from './autosave';
import { downloadBlob } from './download';
import { forgetImages, storeImage } from './images';
import { explainWait, notify, notifyError } from './notices';
import { resetPreferences } from './preferences';
import {
  closeProject,
  finishWork,
  holdProject,
  renameOpenProject,
  unsaved,
  useStudio,
} from './studio';
import { isOnlyTab } from './tabs';

interface LibraryState {
  /** Null until the first read finishes. */
  projects: Project[] | null;
  damagedIds: string[];
  collections: Collection[];
  /** False when this browser refuses to store anything. */
  persistent: boolean;
}

export const useLibrary = create<LibraryState>(() => ({
  projects: null,
  damagedIds: [],
  collections: [],
  persistent: true,
}));

export async function refreshLibrary(): Promise<void> {
  try {
    await flushSave();
    const repository = await getRepository();
    const [listing, collections] = await Promise.all([
      repository.listProjects(),
      repository.listCollections(),
    ]);
    useLibrary.setState({ ...listing, collections, persistent: repository.persistent });
  } catch (error) {
    useLibrary.setState((state) => ({ projects: state.projects ?? [] }));
    notifyError(toStorageError(error).message);
  }
}

/** Runs a storage task, then refreshes the lists. Reports a problem instead of throwing. */
async function attempt<T>(task: () => Promise<T>): Promise<T | null> {
  let result: T | null = null;
  try {
    result = await task();
  } catch (error) {
    notifyError(toStorageError(error).message);
  }
  // Even a task that failed may have changed something.
  await refreshLibrary();
  return result;
}

/** New projects open the way this person is most likely to look at YouTube. */
function startingView(): Partial<ProjectView> {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const onPhone = window.matchMedia('(max-width: 719px)').matches;
  return {
    device: onPhone ? 'mobile' : 'desktop',
    youtubeTheme: prefersDark ? 'dark' : 'light',
  };
}

async function store(project: Project): Promise<string> {
  await storeProject(project);
  return project.id;
}

/** The newest version of a project. A list can be older than what someone typed in any tab. */
async function newest({ id }: Project): Promise<Project | null> {
  const { project } = useStudio.getState();
  if (project?.id === id) return project;
  await flushSave();
  return unsaved.get(id) ?? (await getRepository()).getProject(id);
}

/** The project that was open last, if it is still there. */
export async function findLastProject(): Promise<string | null> {
  try {
    const repository = await getRepository();
    const id = await repository.getLastProjectId();
    return id && (await repository.getProject(id)) ? id : null;
  } catch {
    return null;
  }
}

export async function startNewProject(): Promise<string | null> {
  return attempt(async () => {
    const { projects } = await (await getRepository()).listProjects();
    const name = uniqueName(
      'Untitled project',
      projects.map((project) => project.name),
    );
    return store(createProject({ name, doc: starterDoc(), view: startingView() }));
  });
}

/** Opens the sample project. It is created on first use, and kept if someone edits it. */
export async function openSampleProject(): Promise<string | null> {
  return attempt(async () => {
    const existing = await (await getRepository()).getProject(SAMPLE_PROJECT_ID);
    return existing ? existing.id : store(sampleProject(startingView()));
  });
}

/** Closes a project that is about to be replaced or deleted. Nothing stores it after this. */
async function dropProject(id: string): Promise<void> {
  if (useStudio.getState().project?.id === id) {
    useStudio.setState({ save: 'saved' });
    closeProject();
  }
  // Its last edits may still be on their way, or an import that shares its images.
  await finishWork();
  unsaved.delete(id);
}

export async function resetSampleProject(): Promise<void> {
  await dropProject(SAMPLE_PROJECT_ID);
  await attempt(() => store(sampleProject(startingView())));
}

export async function copyProject(project: Project): Promise<string | null> {
  const taken = (useLibrary.getState().projects ?? []).map(({ name }) => name);
  return attempt(async () => store(duplicateProject((await newest(project)) ?? project, taken)));
}

export async function renameProject(project: Project, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed || trimmed === project.name) return;
  await attempt(async () => {
    const current = await newest(project);
    if (!current) return;
    if (useStudio.getState().project?.id === current.id) renameOpenProject(trimmed);
    else await store({ ...current, name: trimmed, updatedAt: Date.now() });
  });
}

/**
 * Images of the open project, including those that only its undo history still mentions. Without
 * this, undoing could bring back a thumbnail whose image is gone after the next visit.
 */
function imagesInUse(): Set<string> {
  const { project, history } = useStudio.getState();
  const steps = [...history.past, ...history.future].map(({ state }) => state.doc);
  const docs = project ? [project.doc, ...steps] : [];
  return new Set(docs.flatMap((doc) => [...assetIdsIn(refsInDoc(doc))]));
}

/** Removes images that a deleted project or collection was the last to use. */
async function removeImages(refs: Iterable<ImageRef>): Promise<void> {
  const repository = await getRepository();
  await repository
    .removeUnusedAssets({ only: assetIdsIn(refs), keep: imagesInUse() })
    // The next visit cleans up again.
    .catch(() => 0);
}

export async function deleteProject(id: string): Promise<void> {
  await dropProject(id);
  await attempt(async () => {
    const repository = await getRepository();
    const project = await repository.getProject(id).catch(() => null);
    await repository.deleteProject(id);
    announceDeletion(id);
    if ((await repository.getLastProjectId()) === id) await repository.setLastProjectId(null);
    if (project) await removeImages(refsInDoc(project.doc));
  });
}

export async function exportProject(project: Project): Promise<void> {
  const current = (await newest(project).catch(() => null)) ?? project;
  const repository = await getRepository();
  const ids = [...assetIdsIn(refsInDoc(current.doc))];
  const found = await Promise.all(ids.map((id) => repository.getAsset(id).catch(() => null)));
  const assets = found.filter((asset) => asset !== null);
  if (!fitsInProjectFile(assets)) {
    notifyError(
      'These images are too large for one project file. Duplicate the project, and remove a different half of the images from each copy.',
    );
    return;
  }
  try {
    const contents = serializeProject(current, assets);
    downloadBlob(new Blob([contents], { type: 'application/json' }), projectFileName(current));
  } catch {
    notifyError('Your browser ran out of memory for this file. Close other tabs and try again.');
    return;
  }
  const missing = ids.length - assets.length;
  if (missing === 0) notify('Project file saved to your downloads.');
  else {
    notifyError(
      missing === 1
        ? 'Project file saved, but one image is not in it because this browser no longer has it.'
        : `Project file saved, but ${missing} images are not in it because this browser no longer has them.`,
    );
  }
}

async function readText(file: File): Promise<string> {
  if (file.size > MAX_PROJECT_FILE_BYTES) {
    throw new InvalidDataError('This file is larger than any FeedLens project can be.');
  }
  try {
    return await file.text();
  } catch {
    throw new InvalidDataError(
      'This file could not be read. It may have been moved or deleted since you chose it.',
    );
  }
}

/** Stores the contents of a project file next to everything else, without touching any of it. */
async function unpackProject(file: File): Promise<string> {
  const { project, assets, missingImages } = parseProjectFile(await readText(file));
  const images = new Map<ImageRef, ImageRef>();
  let missing = missingImages;
  try {
    for (const asset of assets) {
      if (await canShow(asset)) {
        // The id in the file is not trusted, because an image of another project may have it.
        const id = await contentId(asset.data);
        images.set(`asset:${asset.id}`, await storeImage({ ...asset, id }));
      } else missing += 1;
    }
    const { projects } = await (await getRepository()).listProjects();
    const name = uniqueName(
      project.name,
      projects.map((other) => other.name),
    );
    const doc = replaceRefs(project.doc, (ref) => images.get(ref) ?? ref);
    // A new id means importing a file twice never overwrites work.
    const id = await store({ ...project, id: createId(), name, doc, updatedAt: Date.now() });
    if (missing === 0) notify(`Imported “${name}”.`);
    else {
      notifyError(
        `Imported “${name}”, but ${missing === 1 ? 'one image was' : `${missing} images were`} missing or damaged.`,
      );
    }
    return id;
  } catch (error) {
    await removeImages(images.values());
    throw error;
  }
}

/** Reads a project file. Returns the id of the imported project, or null with a notice. */
export async function importProject(file: File): Promise<string | null> {
  let id: string | null = null;
  try {
    id = await explainWait('Importing the project', holdProject(unpackProject(file)));
  } catch (error) {
    notifyError(error instanceof InvalidDataError ? error.message : toStorageError(error).message);
  }
  await refreshLibrary();
  return id;
}

export async function saveCollection(name: string, videos: readonly ListedVideo[]): Promise<void> {
  const now = Date.now();
  const taken = useLibrary.getState().collections.map((collection) => collection.name);
  const collection: Collection = {
    id: createId(),
    name: uniqueName(name.trim() || 'My collection', taken),
    videos: [...videos],
    createdAt: now,
    updatedAt: now,
  };
  const saved = await attempt(async () => {
    await (await getRepository()).saveCollection(collection);
    return true;
  });
  if (saved) notify(`Saved “${collection.name}”. You can load it in any project.`);
}

export async function renameCollection(collection: Collection, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed || trimmed === collection.name) return;
  await attempt(async () =>
    (await getRepository()).saveCollection({ ...collection, name: trimmed, updatedAt: Date.now() }),
  );
}

export async function deleteCollection({ id, videos }: Collection): Promise<void> {
  await attempt(async () => {
    await finishWork();
    await (await getRepository()).deleteCollection(id);
    await removeImages(refsInVideos(videos));
  });
}

export async function clearEverything(): Promise<boolean> {
  closeProject();
  const cleared = await attempt(async () => {
    // An image that is still being prepared would otherwise be stored after the rest is gone.
    await finishWork();
    unsaved.clear();
    await (await getRepository()).clear();
    announceDeletion(null);
    return true;
  });
  if (!cleared) return false;
  forgetImages();
  resetPreferences();
  return true;
}

/** Images from abandoned uploads are removed once they are an hour old. */
export async function tidyStorage(): Promise<void> {
  // Undo in another tab may bring back images that nothing else mentions.
  if (!(await isOnlyTab())) return;
  const HOUR = 60 * 60 * 1000;
  const repository = await getRepository();
  await repository
    .removeUnusedAssets({ olderThan: Date.now() - HOUR, keep: imagesInUse() })
    .catch(() => 0);
}

import { create } from 'zustand';
import { createId } from '@/core/ids';
import {
  assetIdsIn,
  createProject,
  duplicateProject,
  refsInDoc,
  refsInVideos,
} from '@/core/project';
import {
  MAX_PROJECT_FILE_BYTES,
  parseProjectFile,
  projectFileName,
  serializeProject,
} from '@/core/projectFile';
import { uniqueName } from '@/core/text';
import type { Asset, Collection, ImageRef, ListedVideo, Project, ProjectView } from '@/core/types';
import { InvalidDataError } from '@/core/normalize';
import { SAMPLE_PROJECT_ID, sampleProject, starterDoc } from '@/samples';
import { getRepository, toStorageError } from '@/storage';
import { announceDeletion, flushSave, storeProject } from './autosave';
import { downloadBlob } from './download';
import { forgetImages } from './images';
import { notify, notifyError } from './notices';
import { resetPreferences } from './preferences';
import { closeProject, finishWork, renameOpenProject, unsaved, useStudio } from './studio';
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
  const steps = [...history.past, ...history.future].map(({ state }) => state);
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

async function assetsOf(project: Project): Promise<Asset[]> {
  const repository = await getRepository();
  const ids = [...assetIdsIn(refsInDoc(project.doc))];
  const found = await Promise.all(ids.map((id) => repository.getAsset(id)));
  return found.filter((asset) => asset !== null);
}

export async function exportProject(project: Project): Promise<void> {
  try {
    const current = (await newest(project)) ?? project;
    const contents = serializeProject(current, await assetsOf(current));
    downloadBlob(new Blob([contents], { type: 'application/json' }), projectFileName(current));
    notify('Project file saved to your downloads.');
  } catch (error) {
    notifyError(toStorageError(error).message);
  }
}

/** Reads a project file. Returns the id of the imported project, or null with a notice. */
export async function importProject(file: File): Promise<string | null> {
  try {
    if (file.size > MAX_PROJECT_FILE_BYTES) {
      throw new InvalidDataError('This file is larger than any FeedLens project can be.');
    }
    const { project, assets, missingImages } = parseProjectFile(await file.text());
    const repository = await getRepository();
    for (const asset of assets) await repository.saveAsset(asset);
    const { projects } = await repository.listProjects();
    const name = uniqueName(
      project.name,
      projects.map((other) => other.name),
    );
    // A new id means importing a file twice never overwrites work.
    const id = await store({ ...project, id: createId(), name, updatedAt: Date.now() });
    await refreshLibrary();
    if (missingImages > 0) {
      notifyError(
        `Imported “${name}”, but ${missingImages === 1 ? 'one image was' : `${missingImages} images were`} missing from the file.`,
      );
    } else {
      notify(`Imported “${name}”.`);
    }
    return id;
  } catch (error) {
    notifyError(error instanceof InvalidDataError ? error.message : toStorageError(error).message);
    return null;
  }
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

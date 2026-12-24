import { create } from 'zustand';
import { OWN_VIDEO } from '@/core/feed';
import { emptyHistory, record, redo, undo, type History, type HistoryStep } from '@/core/history';
import type { LabSettings, Project, ProjectDoc, ProjectView } from '@/core/types';
import { getRepository } from '@/storage';
import { announce } from './notices';

export type StudioStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'failed';
export type SaveState = 'saved' | 'pending' | 'failed';

/** What undo goes back to: a document, and the variation that was open with it. */
interface Snapshot {
  doc: ProjectDoc;
  variationId: string;
}

interface StudioState {
  /** The project that the status is about. */
  projectId: string | null;
  status: StudioStatus;
  project: Project | null;
  history: History<Snapshot>;
  save: SaveState;
  /** The video whose details are open: `OWN_VIDEO`, or the id of a surrounding video. */
  selectedId: string;
}

const EMPTY: StudioState = {
  projectId: null,
  status: 'idle',
  project: null,
  history: emptyHistory(),
  save: 'saved',
  selectedId: OWN_VIDEO,
};

export const useStudio = create<StudioState>(() => EMPTY);

/** Puts a project that is already in memory on the desk. */
export function showProject(project: Project): void {
  useStudio.setState({ ...EMPTY, projectId: project.id, status: 'ready', project });
}

/** Work that could not be stored. It waits here, so opening the project again brings it back. */
export const unsaved = new Map<string, Project>();

const unfinished = new Set<Promise<unknown>>();

/**
 * Keeps projects in place until work on them is done. Preparing a large image takes seconds, and
 * without this it would land in whichever project is open by then. Saving counts as well, so that
 * nobody opens an old copy while a newer one is still being written.
 */
export function holdProject<T>(work: Promise<T>): Promise<T> {
  unfinished.add(work);
  return work.finally(() => unfinished.delete(work));
}

/** Resolves once nothing is left that wants to change or store a project. */
export async function finishWork(): Promise<void> {
  while (unfinished.size > 0) await Promise.allSettled(unfinished);
}

let requests = 0;

/** Opens a stored project. When several are asked for in a row, the last one wins. */
export async function openProject(id: string): Promise<void> {
  const request = (requests += 1);
  const { project, status } = useStudio.getState();
  if (project?.id === id && status === 'ready') return;
  await finishWork();
  if (request !== requests) return;
  useStudio.setState({ ...EMPTY, projectId: id, status: 'loading' });
  try {
    const repository = await getRepository();
    const kept = unsaved.get(id);
    const found = kept ?? (await repository.getProject(id));
    if (request !== requests) return;
    if (!found) {
      useStudio.setState({ ...EMPTY, projectId: id, status: 'missing' });
      return;
    }
    showProject(found);
    if (kept) useStudio.setState({ save: 'failed' });
    await repository.setLastProjectId(id);
  } catch {
    if (request === requests && !useStudio.getState().project)
      useStudio.setState({ ...EMPTY, projectId: id, status: 'failed' });
  }
}

export function closeProject(): void {
  requests += 1;
  useStudio.setState(EMPTY);
}

function change(recipe: (project: Project) => Project, extra: Partial<StudioState> = {}): void {
  const { project } = useStudio.getState();
  if (!project) return;
  const next = recipe(project);
  if (next === project) return;
  useStudio.setState({ ...extra, project: { ...next, updatedAt: Date.now() }, save: 'pending' });
}

const snapshot = ({ doc, view }: Project): Snapshot => ({
  doc,
  variationId: view.activeVariationId,
});

const find = ({ variations }: ProjectDoc, wanted: string | undefined) =>
  variations.find(({ id }) => id === wanted);

/**
 * Puts a document on the desk and decides which of its variations is open. After an undo, that is
 * the variation it changed. Everything else leaves the open one in place. If that one is gone, the
 * variation from before the change takes over, or else a neighbor.
 */
function withDoc(project: Project, doc: ProjectDoc, before?: string): Project {
  const { activeVariationId } = project.view;
  const place = project.doc.variations.findIndex(({ id }) => id === activeVariationId);
  const earlier = find(doc, before);
  const changed = earlier !== find(project.doc, before);
  const open =
    (changed ? earlier : undefined) ??
    find(doc, activeVariationId) ??
    earlier ??
    doc.variations[place] ??
    doc.variations.at(-1);
  if (!open || open.id === activeVariationId) return { ...project, doc };
  return { ...project, doc, view: { ...project.view, activeVariationId: open.id } };
}

/**
 * Applies an undoable change.
 *
 * The label finishes the sentence "Undo …". Edits that share a merge key within a short time,
 * such as typing in one field, become a single step.
 */
export function edit(
  label: string,
  recipe: (doc: ProjectDoc) => ProjectDoc,
  mergeKey: string | null = null,
): void {
  const { project, history } = useStudio.getState();
  if (!project) return;
  const doc = recipe(project.doc);
  if (doc === project.doc) return;
  change((current) => withDoc(current, doc), {
    history: record(history, snapshot(project), label, mergeKey, Date.now()),
  });
}

function step(
  move: (history: History<Snapshot>, present: Snapshot) => HistoryStep<Snapshot> | null,
  verb: string,
): void {
  const { project, history } = useStudio.getState();
  const result = project && move(history, snapshot(project));
  if (!result) return;
  const { doc, variationId } = result.state;
  change((current) => withDoc(current, doc, variationId), { history: result.history });
  announce(`${verb} ${result.label}`);
}

export const undoEdit = () => step(undo, 'Undid:');
export const redoEdit = () => step(redo, 'Redid:');

export function setView(patch: Partial<ProjectView>): void {
  change((project) => ({ ...project, view: { ...project.view, ...patch } }));
}

export function setLab(patch: Partial<LabSettings>): void {
  change((project) => ({ ...project, lab: { ...project.lab, ...patch } }));
}

export function renameOpenProject(name: string): void {
  const trimmed = name.trim();
  if (trimmed)
    change((project) => (project.name === trimmed ? project : { ...project, name: trimmed }));
}

export const selectVideo = (selectedId: string) => useStudio.setState({ selectedId });

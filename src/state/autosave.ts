import type { Project } from '@/core/types';
import { getRepository, toStorageError } from '@/storage';
import { notifyError } from './notices';
import { closeProject, holdProject, openProject, showProject, unsaved, useStudio } from './studio';

const DELAY = 500;
const CHANNEL = 'feedlens';

/** What tabs tell each other. */
interface News {
  /** Null when it is about every project. */
  projectId: string | null;
  /** When it changed. Infinity says that it is gone. */
  updatedAt: number;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let channel: BroadcastChannel | null = null;
let writing: Promise<void> = Promise.resolve();

function tellOtherTabs(news: News): void {
  channel?.postMessage(news);
}

/** Stores a project. Other tabs that show it follow along. */
export async function storeProject(project: Project): Promise<void> {
  await (await getRepository()).saveProject(project);
  tellOtherTabs({ projectId: project.id, updatedAt: project.updatedAt });
}

/** Closes a deleted project in other tabs, or every project. An edit there would restore it. */
export function announceDeletion(projectId: string | null): void {
  tellOtherTabs({ projectId, updatedAt: Infinity });
}

async function write(project: Project): Promise<void> {
  try {
    await storeProject(project);
    unsaved.delete(project.id);
    // Something may have changed while this was being written. Then it is not saved yet.
    if (useStudio.getState().project === project) useStudio.setState({ save: 'saved' });
  } catch (error) {
    unsaved.set(project.id, project);
    if (useStudio.getState().project?.id === project.id) useStudio.setState({ save: 'failed' });
    notifyError(toStorageError(error).message);
  }
}

/** Writes a project after those that are waiting already, so an older copy never comes last. */
function queue(project: Project): void {
  writing = writing.then(() => write(project));
  void holdProject(writing);
}

/** Writes any waiting changes now. Resolves once they are stored. */
export function flushSave(): Promise<void> {
  clearTimeout(timer);
  timer = undefined;
  const { project, save } = useStudio.getState();
  // Projects that could not be saved when they were left get another chance as well.
  for (const left of unsaved.values()) if (left.id !== project?.id) queue(left);
  if (project && save !== 'saved') queue(project);
  return writing;
}

/** Two tabs can show the same project. The one without unsaved work follows the other. */
async function followOtherTab({ projectId, updatedAt }: News): Promise<void> {
  const { project, save } = useStudio.getState();
  if (!project || save !== 'saved' || project.updatedAt >= updatedAt) return;
  if (projectId !== null && projectId !== project.id) return;
  const repository = await getRepository();
  // When this fails, the copy on screen is the best there is.
  const newer = await repository.getProject(project.id).catch(() => project);
  // Another project may be open by now, or someone may have typed.
  if (newer === project || useStudio.getState().project !== project) return;
  if (newer) showProject(newer);
  else {
    closeProject();
    // Finds nothing, and says so.
    await openProject(project.id);
  }
}

export function startAutosave(): () => void {
  const stop = useStudio.subscribe(({ project, save }, previous) => {
    // Leaving a project must not drop its last edits, nor those that could not be saved before.
    if (previous.project && project?.id !== previous.project.id && previous.save !== 'saved') {
      clearTimeout(timer);
      queue(previous.project);
      return;
    }
    if (project !== previous.project && save === 'pending') {
      clearTimeout(timer);
      timer = setTimeout(() => void flushSave(), DELAY);
    }
  });
  const onHide = () => {
    if (document.visibilityState === 'hidden') void flushSave();
  };
  // Only a write that starts this early is finished before the page is gone. Phones do not send
  // the event, but there people cannot leave without hiding the page first.
  const onLeave = (event: BeforeUnloadEvent) => {
    void flushSave();
    // The browser asks before it closes a page with work that could not be saved.
    if (unsaved.size > 0) event.preventDefault();
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('beforeunload', onLeave);
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event: MessageEvent<News>) => void followOtherTab(event.data);
  }
  return () => {
    stop();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('beforeunload', onLeave);
    channel?.close();
    channel = null;
  };
}

import type { Project } from '@/core/types';
import { getRepository, toStorageError } from '@/storage';
import { notifyError } from './notices';
import { showProject, useStudio } from './studio';

const DELAY = 500;
const CHANNEL = 'feedlens';

interface SavedMessage {
  projectId: string;
  updatedAt: number;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let channel: BroadcastChannel | null = null;
let writing: Promise<void> = Promise.resolve();

async function write(project: Project): Promise<void> {
  try {
    await (await getRepository()).saveProject(project);
    // Something may have changed while this was being written. Then it is not saved yet.
    if (useStudio.getState().project === project) useStudio.setState({ save: 'saved' });
    channel?.postMessage({ projectId: project.id, updatedAt: project.updatedAt });
  } catch (error) {
    if (useStudio.getState().project?.id === project.id) useStudio.setState({ save: 'failed' });
    notifyError(toStorageError(error).message);
  }
}

/** Writes any waiting changes now. Resolves once they are stored. */
export function flushSave(): Promise<void> {
  clearTimeout(timer);
  timer = undefined;
  const { project, save } = useStudio.getState();
  if (project && save !== 'saved') writing = writing.then(() => write(project));
  return writing;
}

/** Two tabs can show the same project. The one without unsaved work takes over the newer copy. */
async function adoptChangesFromOtherTab({ projectId, updatedAt }: SavedMessage): Promise<void> {
  const { project, save } = useStudio.getState();
  if (project?.id !== projectId || save !== 'saved' || project.updatedAt >= updatedAt) return;
  const newer = await (await getRepository()).getProject(projectId).catch(() => null);
  if (newer && useStudio.getState().save === 'saved') showProject(newer);
}

export function startAutosave(): () => void {
  const stop = useStudio.subscribe(({ project, save }, previous) => {
    // Leaving a project must not drop its last edits.
    if (previous.project && project?.id !== previous.project.id && previous.save === 'pending') {
      const left = previous.project;
      clearTimeout(timer);
      writing = writing.then(() => write(left));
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
  const onLeave = () => void flushSave();
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onLeave);
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event: MessageEvent<SavedMessage>) =>
      void adoptChangesFromOtherTab(event.data);
  }
  return () => {
    stop();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', onLeave);
    channel?.close();
    channel = null;
  };
}

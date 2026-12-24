import { navigate } from '@/app/router';
import { openSampleProject, startNewProject } from '@/state/library';

let opening = false;

async function openWhenReady(prepare: () => Promise<string | null>): Promise<void> {
  // Storage can take a moment. A second click in that time must not make a second project.
  if (opening) return;
  opening = true;
  try {
    const projectId = await prepare();
    if (projectId) navigate({ page: 'studio', projectId, compare: false });
  } finally {
    opening = false;
  }
}

export const startCreating = () => openWhenReady(startNewProject);
export const openSample = () => openWhenReady(openSampleProject);

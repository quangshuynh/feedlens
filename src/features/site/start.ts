import { navigate } from '@/app/router';
import { openSampleProject, startNewProject } from '@/state/library';

async function openWhenReady(project: Promise<string | null>): Promise<void> {
  const projectId = await project;
  if (projectId) navigate({ page: 'studio', projectId, compare: false });
}

export const startCreating = () => openWhenReady(startNewProject());
export const openSample = () => openWhenReady(openSampleProject());

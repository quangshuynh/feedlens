import { useEffect, useState } from 'react';
import { navigate, parseRoute, useRoute } from '@/app/router';
import { parseVideoId } from '@/core/youtubeUrl';
import { imageFilesFrom } from '@/media/ingest';
import { addThumbnails } from '@/state/actions';
import { importProject, startNewProject } from '@/state/library';
import { notifyError } from '@/state/notices';
import { openProject, useStudio } from '@/state/studio';
import { setSession } from './session';
import s from './WindowDrop.module.css';

const inStudio = () => parseRoute(window.location.hash).page === 'studio';

async function addTo(projectId: string, images: File[]): Promise<boolean> {
  await openProject(projectId);
  if (useStudio.getState().project?.id !== projectId) return false;
  void addThumbnails(images);
  return true;
}

/** Images join the project on screen. Outside the workspace, they start one of their own. */
async function receiveImages(images: File[]) {
  const route = parseRoute(window.location.hash);
  if (route.page === 'studio' && (await addTo(route.projectId, images))) return;
  const projectId = await startNewProject();
  if (projectId && (await addTo(projectId, images)))
    navigate({ page: 'studio', projectId, compare: false });
}

async function receiveFiles(transfer: DataTransfer | null) {
  const images = imageFilesFrom(transfer);
  const projectFile = [...(transfer?.files ?? [])].find(({ name }) => /\.json$/i.test(name));
  if (images.length > 0) await receiveImages(images);
  else if (projectFile) {
    const id = await importProject(projectFile);
    if (id) navigate({ page: 'studio', projectId: id, compare: false });
  } else {
    notifyError('FeedLens reads PNG, JPEG, WebP and AVIF images, and its own project files.');
  }
}

/** Lets people drop or paste anywhere, on any page. */
export function WindowDrop() {
  const route = useRoute();
  const [over, setOver] = useState(false);

  useEffect(() => {
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
    const onDragOver = (event: DragEvent) => {
      // Without this, a file dropped slightly off target would replace the whole page.
      if (!hasFiles(event)) return;
      const handledInside = event.defaultPrevented;
      event.preventDefault();
      setOver(!handledInside);
    };
    const onDragLeave = (event: DragEvent) => {
      if (event.relatedTarget === null) setOver(false);
    };
    const onDrop = (event: DragEvent) => {
      setOver(false);
      if (event.defaultPrevented || !hasFiles(event)) return;
      event.preventDefault();
      void receiveFiles(event.dataTransfer);
    };
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const typing = target?.closest('input, textarea, [contenteditable="true"]');
      const text = event.clipboardData?.getData('text/plain').trim() ?? '';
      const images = imageFilesFrom(event.clipboardData);
      if (images.length > 0 && !(typing && text)) {
        event.preventDefault();
        void receiveImages(images);
      } else if (!typing && inStudio() && text.split(/\s+/).some((word) => parseVideoId(word))) {
        event.preventDefault();
        setSession({ importLinks: text });
      }
    };
    // Dropping on a nested target stops the event there, so the overlay has to be cleared early.
    const onAnyDrop = () => setOver(false);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onAnyDrop, true);
    window.addEventListener('drop', onDrop);
    document.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onAnyDrop, true);
      window.removeEventListener('drop', onDrop);
      document.removeEventListener('paste', onPaste);
    };
  }, []);

  if (!over) return null;
  return (
    <div className={s.overlay}>
      <p>
        {route.page === 'studio'
          ? 'Drop to add as your thumbnail'
          : 'Drop to start a project with this thumbnail'}
      </p>
    </div>
  );
}

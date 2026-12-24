import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '@/core/project';
import { setRepository } from '@/storage';
import { MemoryRepository } from '@/storage/memoryRepository';
import { flushSave, startAutosave } from './autosave';
import { useNotices } from './notices';
import { closeProject, openProject, setView, showProject, useStudio } from './studio';

let repository: MemoryRepository;
let stop: () => void;
const saveState = () => useStudio.getState().save;

beforeEach(async () => {
  vi.useFakeTimers();
  await flushSave();
  closeProject();
  useNotices.setState({ notices: [], announcement: '' });
  repository = new MemoryRepository();
  setRepository(repository);
  stop = startAutosave();
});

afterEach(() => {
  stop();
  vi.useRealTimers();
});

describe('autosave', () => {
  it('waits for a pause, then saves once', async () => {
    const save = vi.spyOn(repository, 'saveProject');
    const project = createProject({ name: 'Test' });
    showProject(project);
    for (const desktopWidth of [1000, 1100, 1200]) {
      setView({ desktopWidth });
      await vi.advanceTimersByTimeAsync(200);
    }
    expect(save).not.toHaveBeenCalled();
    expect(saveState()).toBe('pending');
    await vi.advanceTimersByTimeAsync(500);
    expect(save).toHaveBeenCalledOnce();
    expect(saveState()).toBe('saved');
    expect((await repository.getProject(project.id))?.view.desktopWidth).toBe(1200);
  });

  it('does not lose the last edits when another project opens', async () => {
    const first = createProject({ name: 'First' });
    showProject(first);
    setView({ surface: 'search' });
    showProject(createProject({ name: 'Second' }));
    await vi.advanceTimersByTimeAsync(0);
    expect((await repository.getProject(first.id))?.view.surface).toBe('search');
  });

  it('saves when the page is about to go away', async () => {
    const project = createProject({ name: 'Test' });
    showProject(project);
    setView({ surface: 'search' });
    // Browsers drop writes that start later than this, for example on "pagehide".
    window.dispatchEvent(new Event('beforeunload'));
    await vi.advanceTimersByTimeAsync(0);
    expect((await repository.getProject(project.id))?.view.surface).toBe('search');
  });

  it('tries again when someone leaves a project that could not be saved', async () => {
    const first = createProject({ name: 'First' });
    showProject(first);
    vi.spyOn(repository, 'saveProject').mockRejectedValueOnce(new Error('Busy'));
    setView({ surface: 'search' });
    await vi.advanceTimersByTimeAsync(500);
    expect(saveState()).toBe('failed');
    showProject(createProject({ name: 'Second' }));
    await vi.advanceTimersByTimeAsync(0);
    expect((await repository.getProject(first.id))?.view.surface).toBe('search');
  });

  it('keeps what could not be saved until the project is opened again', async () => {
    const first = createProject({ name: 'First' });
    const second = createProject({ name: 'Second' });
    await repository.saveProject(first);
    await repository.saveProject(second);
    showProject(first);
    vi.spyOn(repository, 'saveProject').mockRejectedValue(new Error('Full'));
    setView({ surface: 'search' });
    await openProject(second.id);
    await vi.advanceTimersByTimeAsync(0);

    // Closing the page would lose it now, so the browser has to ask.
    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);
    await vi.advanceTimersByTimeAsync(0);

    vi.mocked(repository.saveProject).mockRestore();
    await openProject(first.id);
    expect(useStudio.getState().project?.view.surface).toBe('search');
    expect(saveState()).toBe('failed');
    await flushSave();
    expect(saveState()).toBe('saved');
    expect((await repository.getProject(first.id))?.view.surface).toBe('search');
    const leavingLater = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leavingLater);
    expect(leavingLater.defaultPrevented).toBe(false);
  });

  it('closes a project that was deleted in another tab', async () => {
    const project = createProject({ name: 'Test' });
    showProject(project);
    const otherTab = new BroadcastChannel('feedlens');
    otherTab.postMessage({ projectId: project.id, updatedAt: Infinity });
    await vi.waitFor(() => expect(useStudio.getState().status).toBe('missing'));
    otherTab.close();
    expect(useStudio.getState().project).toBeNull();
  });

  it('ignores news about a project that was left in the meantime', async () => {
    const first = createProject({ name: 'First' });
    const newer = { ...first, name: 'Changed in another tab', updatedAt: first.updatedAt + 1000 };
    const second = createProject({ name: 'Second' });
    showProject(first);
    const read = vi.spyOn(repository, 'getProject').mockImplementationOnce(() => {
      showProject(second);
      return Promise.resolve(newer);
    });
    const otherTab = new BroadcastChannel('feedlens');
    otherTab.postMessage({ projectId: first.id, updatedAt: newer.updatedAt });
    await vi.waitFor(() => expect(read).toHaveBeenCalled());
    await vi.advanceTimersByTimeAsync(0);
    otherTab.close();
    expect(useStudio.getState().project).toBe(second);
  });

  it('stays unsaved when something changes during a save', async () => {
    showProject(createProject({ name: 'Test' }));
    let finish = () => undefined as void;
    vi.spyOn(repository, 'saveProject').mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve)),
    );
    setView({ surface: 'search' });
    await vi.advanceTimersByTimeAsync(500);
    setView({ surface: 'channel' });
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(saveState()).toBe('pending');
    await vi.advanceTimersByTimeAsync(500);
    expect(saveState()).toBe('saved');
  });

  it('says when the browser runs out of space', async () => {
    showProject(createProject({ name: 'Test' }));
    vi.spyOn(repository, 'saveProject').mockRejectedValueOnce(
      new DOMException('Full', 'QuotaExceededError'),
    );
    setView({ surface: 'search' });
    await vi.advanceTimersByTimeAsync(500);
    expect(saveState()).toBe('failed');
    const [notice] = useNotices.getState().notices;
    expect(notice?.tone).toBe('error');
    expect(notice?.message).toContain('run out of storage');
  });
});

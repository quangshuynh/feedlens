import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createListedVideo, createProject, updateVariation } from '@/core/project';
import type { Project } from '@/core/types';
import { setRepository } from '@/storage';
import { MemoryRepository } from '@/storage/memoryRepository';
import { stubObjectUrls, testAsset, testThumbnail } from '@/test/images';
import { flushSave, startAutosave } from './autosave';
import { downloadBlob } from './download';
import { storeImage } from './images';
import {
  clearEverything,
  copyProject,
  deleteCollection,
  deleteProject,
  exportProject,
  importProject,
  openSampleProject,
  refreshLibrary,
  renameProject,
  resetSampleProject,
  saveCollection,
  startNewProject,
  tidyStorage,
  useLibrary,
} from './library';
import { useNotices } from './notices';
import {
  closeProject,
  edit,
  holdProject,
  openProject,
  showProject,
  undoEdit,
  useStudio,
} from './studio';

vi.mock('./download', () => ({ downloadBlob: vi.fn() }));

let repository: MemoryRepository;
let stopAutosave: () => void;

const names = () => useLibrary.getState().projects?.map(({ name }) => name);
const notices = () => useNotices.getState().notices.map(({ tone, message }) => [tone, message]);
const file = (contents: string, name = 'project.feedlens.json') => new File([contents], name);

const listed = (name: string) =>
  useLibrary.getState().projects!.find((item) => item.name === name)!;
const titleOf = (project: Project | null | undefined) => project?.doc.variations[0]?.title;
const typeTitle = (title: string) =>
  edit('Change title', (doc) => updateVariation(doc, doc.variations[0]!.id, { title }));
const lastDownload = (): Promise<string> => vi.mocked(downloadBlob).mock.lastCall![0].text();

function projectWithImage(name: string, assetId: string): Project {
  const { doc, ...project } = createProject({ name });
  const [first] = doc.variations;
  return {
    ...project,
    doc: updateVariation(doc, first!.id, { title: name, thumbnail: testThumbnail(assetId) }),
  };
}

beforeEach(async () => {
  stubObjectUrls();
  closeProject();
  repository = new MemoryRepository();
  setRepository(repository);
  useNotices.setState({ notices: [], announcement: '' });
  vi.mocked(downloadBlob).mockClear();
  stopAutosave = startAutosave();
  await refreshLibrary();
});

afterEach(() => stopAutosave());

describe('projects', () => {
  it('get a name of their own', async () => {
    const first = await startNewProject();
    await startNewProject();
    expect(names()?.sort()).toEqual(['Untitled project', 'Untitled project 2']);

    const original = useLibrary.getState().projects!.find(({ id }) => id === first)!;
    await copyProject(original);
    await renameProject(original, '  Lens video  ');
    await renameProject(original, '   ');
    expect(names()).toContain('Lens video');
    expect(names()).toHaveLength(3);
  });

  it('keep what another tab has saved when they are renamed, copied or exported', async () => {
    const id = await startNewProject();
    const old = listed('Untitled project');
    const doc = updateVariation(old.doc, old.doc.variations[0]!.id, { title: 'Newer' });
    await repository.saveProject({ ...old, doc });

    await exportProject(old);
    expect(await lastDownload()).toContain('"Newer"');
    const copy = await copyProject(old);
    expect(titleOf(await repository.getProject(copy!))).toBe('Newer');
    await renameProject(old, 'Lens');
    const renamed = await repository.getProject(id!);
    expect(renamed?.name).toBe('Lens');
    expect(titleOf(renamed)).toBe('Newer');
  });

  it('take a new name along when they are still open', async () => {
    const id = await startNewProject();
    await openProject(id!);
    await renameProject(listed('Untitled project'), 'Lens');
    await openProject(id!);
    typeTitle('Typed afterwards');
    await flushSave();
    expect((await repository.getProject(id!))?.name).toBe('Lens');
  });

  it('tell other tabs about a new name', async () => {
    const id = await startNewProject();
    const otherTab = new BroadcastChannel('feedlens');
    const news = vi.fn<(data: unknown) => void>();
    otherTab.onmessage = ({ data }: MessageEvent<unknown>) => news(data);
    await renameProject(listed('Untitled project'), 'Lens');
    await vi.waitFor(() =>
      expect(news).toHaveBeenCalledWith(expect.objectContaining({ projectId: id })),
    );
    otherTab.close();
  });

  it('are closed in other tabs when they are deleted', async () => {
    const id = await startNewProject();
    const otherTab = new BroadcastChannel('feedlens');
    const news = vi.fn<(data: unknown) => void>();
    otherTab.onmessage = ({ data }: MessageEvent<unknown>) => news(data);
    await deleteProject(id!);
    await vi.waitFor(() =>
      expect(news).toHaveBeenCalledWith({ projectId: id, updatedAt: Infinity }),
    );
    await clearEverything();
    await vi.waitFor(() =>
      expect(news).toHaveBeenCalledWith({ projectId: null, updatedAt: Infinity }),
    );
    otherTab.close();
  });

  it('open with their latest edits, even while those are still being written', async () => {
    const [first, second] = [await startNewProject(), await startNewProject()];
    await openProject(first!);
    typeTitle('Newest');
    const save = repository.saveProject.bind(repository);
    let finish = () => undefined as void;
    vi.spyOn(repository, 'saveProject').mockImplementationOnce(async (project) => {
      await new Promise<void>((resolve) => (finish = resolve));
      return save(project);
    });
    await openProject(second!);
    const back = openProject(first!);
    await vi.waitFor(() => expect(repository.saveProject).toHaveBeenCalled());
    finish();
    await back;
    expect(titleOf(useStudio.getState().project)).toBe('Newest');
  });

  it('stay deleted, even right after an edit', async () => {
    const id = await startNewProject();
    await openProject(id!);
    typeTitle('Too late');
    await deleteProject(id!);
    await flushSave();
    expect(await repository.getProject(id!)).toBeNull();
    expect(names()).toEqual([]);
  });

  it('leave the list even when tidying up after them fails', async () => {
    await repository.saveAsset(testAsset('only-here'));
    await repository.saveProject(projectWithImage('Doomed', 'only-here'));
    await refreshLibrary();
    vi.spyOn(repository, 'removeUnusedAssets').mockRejectedValueOnce(new Error('Busy'));
    await deleteProject(listed('Doomed').id);
    expect(names()).toEqual([]);
  });

  it('are forgotten completely when deleted', async () => {
    const project = projectWithImage('Doomed', 'only-here');
    await repository.saveAsset(testAsset('only-here'));
    await repository.saveProject(project);
    await openProject(project.id);
    await deleteProject(project.id);
    expect(names()).toEqual([]);
    expect(useStudio.getState().project).toBeNull();
    expect(await repository.getLastProjectId()).toBeNull();
    expect(await repository.getAsset('only-here')).toBeNull();
  });

  it('keep images that only undo can bring back', async () => {
    const open = projectWithImage('Open', 'removed-by-accident');
    await repository.saveAsset(testAsset('removed-by-accident'));
    await repository.saveProject(open);
    await repository.saveProject(createProject({ name: 'Other' }));
    await openProject(open.id);
    edit('Remove thumbnail', (doc) =>
      updateVariation(doc, doc.variations[0]!.id, { thumbnail: null }),
    );
    await flushSave();

    await refreshLibrary();
    await deleteProject(useLibrary.getState().projects!.find(({ name }) => name === 'Other')!.id);
    undoEdit();
    const ref = useStudio.getState().project?.doc.variations[0]?.thumbnail?.ref;
    expect(ref).toBe('asset:removed-by-accident');
    expect(await repository.getAsset('removed-by-accident')).not.toBeNull();
  });

  it('leave images alone that are still being added to another one', async () => {
    const [first, second] = [await startNewProject(), await startNewProject()];
    await openProject(first!);
    await storeImage(testAsset('just-added'));
    let finish = () => undefined as void;
    const adding = holdProject(
      new Promise<void>((resolve) => (finish = resolve)).then(() =>
        edit('Add thumbnail', (doc) =>
          updateVariation(doc, doc.variations[0]!.id, { thumbnail: testThumbnail('just-added') }),
        ),
      ),
    );
    const deleting = deleteProject(second!);
    setTimeout(finish, 20);
    await Promise.all([adding, deleting]);
    expect(await repository.getAsset('just-added')).not.toBeNull();
  });

  it('go back to the original sample, even right after an edit', async () => {
    const id = await openSampleProject();
    const original = titleOf(await repository.getProject(id!));
    await openProject(id!);
    typeTitle('Not kept');
    await resetSampleProject();
    await flushSave();
    expect(titleOf(await repository.getProject(id!))).toBe(original);
  });

  it('open the same sample every time', async () => {
    const id = await openSampleProject();
    await openProject(id!);
    edit('Change title', (doc) => updateVariation(doc, doc.variations[0]!.id, { title: 'Mine' }));
    await flushSave();
    closeProject();
    expect(await openSampleProject()).toBe(id);
    await openProject(id!);
    expect(useStudio.getState().project?.doc.variations[0]?.title).toBe('Mine');
  });
});

describe('project files', () => {
  async function exported(project: Project): Promise<string> {
    await exportProject(project);
    return lastDownload();
  }

  it('bring back a project with its images, without replacing anything', async () => {
    const project = projectWithImage('Lens', 'thumb');
    await repository.saveAsset(testAsset('thumb', [7, 8, 9]));
    await repository.saveProject(project);
    const contents = await exported(project);
    expect(vi.mocked(downloadBlob).mock.lastCall?.[1]).toBe('lens.feedlens.json');

    // A different browser starts empty.
    setRepository((repository = new MemoryRepository()));
    const first = await importProject(file(contents));
    const second = await importProject(file(contents));
    expect(first).not.toBe(project.id);
    expect(second).not.toBe(first);
    expect(names()?.sort()).toEqual(['Lens', 'Lens 2']);
    const image = await repository.getAsset('thumb');
    expect([...new Uint8Array(image!.data)]).toEqual([7, 8, 9]);
  });

  it('say how many images are missing', async () => {
    const contents = await exported(projectWithImage('Lens', 'never-stored'));
    expect(await importProject(file(contents))).not.toBeNull();
    expect(notices().at(-1)).toEqual([
      'error',
      'Imported “Lens”, but one image was missing from the file.',
    ]);
  });

  it.each([
    ['not a project at all', 'just text'],
    ['another JSON file', '{"name":"package"}'],
    ['a truncated file', '{"format":"feedlens-project","version":1,"project":{'],
  ])('refuse %s with an explanation', async (_, contents) => {
    expect(await importProject(file(contents))).toBeNull();
    expect(notices()).toHaveLength(1);
    expect(notices()[0]?.[0]).toBe('error');
    expect(names()).toEqual([]);
  });
});

describe('collections', () => {
  it('are saved with a unique name and share their images with projects', async () => {
    await repository.saveAsset(testAsset('rival'));
    const videos = [createListedVideo({ thumbnail: 'asset:rival' })];
    await saveCollection('Rivals', videos);
    await saveCollection('Rivals', videos);
    const { collections } = useLibrary.getState();
    expect(collections.map(({ name }) => name).sort()).toEqual(['Rivals', 'Rivals 2']);

    await deleteCollection(collections[0]!);
    expect(await repository.getAsset('rival')).not.toBeNull();
    await deleteCollection(collections[1]!);
    expect(await repository.getAsset('rival')).toBeNull();
  });
});

describe('tidying up', () => {
  // jsdom has no locks. In browsers, a tab holds its own until it is closed.
  const held: { name: string }[] = [];
  const locks = {
    request: (name: string, _: unknown, run: () => unknown) => {
      held.push({ name });
      return run();
    },
    query: () => Promise.resolve({ held }),
  };

  beforeEach(async () => {
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { locks }));
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() - 2 * 60 * 60 * 1000 });
    await repository.saveAsset(testAsset('abandoned'));
    vi.useRealTimers();
    await repository.saveAsset(testAsset('new'));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('removes old images that nothing uses', async () => {
    await tidyStorage();
    expect(await repository.getAsset('abandoned')).toBeNull();
    expect(await repository.getAsset('new')).not.toBeNull();
  });

  it('waits while another tab is open, because undo may still need them there', async () => {
    held.push({ name: 'feedlens-tab' });
    await tidyStorage();
    expect(await repository.getAsset('abandoned')).not.toBeNull();
    held.pop();
    await tidyStorage();
    expect(await repository.getAsset('abandoned')).toBeNull();
  });

  it('waits when the browser cannot tell', async () => {
    locks.query = () => Promise.reject(new DOMException('Blocked', 'SecurityError'));
    await tidyStorage();
    expect(await repository.getAsset('abandoned')).not.toBeNull();
  });
});

describe('clearing', () => {
  it('removes everything FeedLens stored', async () => {
    showProject(createProject({ name: 'Open' }));
    await startNewProject();
    await saveCollection('Rivals', []);
    expect(await clearEverything()).toBe(true);
    expect(useStudio.getState().project).toBeNull();
    expect(names()).toEqual([]);
    expect(useLibrary.getState().collections).toEqual([]);
  });
});

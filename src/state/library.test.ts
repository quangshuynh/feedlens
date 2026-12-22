import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createListedVideo, createProject, updateVariation } from '@/core/project';
import type { Project } from '@/core/types';
import { setRepository } from '@/storage';
import { MemoryRepository } from '@/storage/memoryRepository';
import { stubObjectUrls, testAsset, testThumbnail } from '@/test/images';
import { flushSave } from './autosave';
import { downloadBlob } from './download';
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
  saveCollection,
  startNewProject,
  useLibrary,
} from './library';
import { useNotices } from './notices';
import { closeProject, edit, openProject, showProject, undoEdit, useStudio } from './studio';

vi.mock('./download', () => ({ downloadBlob: vi.fn() }));

let repository: MemoryRepository;

const names = () => useLibrary.getState().projects?.map(({ name }) => name);
const notices = () => useNotices.getState().notices.map(({ tone, message }) => [tone, message]);
const file = (contents: string, name = 'project.feedlens.json') => new File([contents], name);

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
  await refreshLibrary();
});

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
    const [blob] = vi.mocked(downloadBlob).mock.lastCall!;
    return blob.text();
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

    await deleteCollection(collections[0]!.id);
    expect(await repository.getAsset('rival')).not.toBeNull();
    await deleteCollection(collections[1]!.id);
    expect(await repository.getAsset('rival')).toBeNull();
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

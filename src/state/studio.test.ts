import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject, createVariation, removeVariation, updateVariation } from '@/core/project';
import { setRepository } from '@/storage';
import { MemoryRepository } from '@/storage/memoryRepository';
import {
  closeProject,
  edit,
  openProject,
  redoEdit,
  renameOpenProject,
  setView,
  showProject,
  undoEdit,
  useStudio,
} from './studio';

const studio = () => useStudio.getState();
const titles = () => studio().project?.doc.variations.map(({ title }) => title);

const setTitle = (title: string, mergeKey: string | null = null) =>
  edit(
    'Change title',
    (doc) => updateVariation(doc, doc.variations[0]?.id ?? '', { title }),
    mergeKey,
  );

beforeEach(() => {
  closeProject();
  showProject(createProject({ name: 'Test' }));
});

describe('edit', () => {
  it('changes the project, marks it unsaved and can be undone and redone', () => {
    setTitle('First');
    setTitle('Second');
    expect(titles()).toEqual(['Second']);
    expect(studio().save).toBe('pending');
    undoEdit();
    expect(titles()).toEqual(['First']);
    undoEdit();
    expect(titles()).toEqual(['']);
    undoEdit();
    redoEdit();
    redoEdit();
    expect(titles()).toEqual(['Second']);
  });

  it('merges typing into one step', () => {
    for (const title of ['H', 'He', 'Hey']) setTitle(title, 'title');
    undoEdit();
    expect(titles()).toEqual(['']);
  });

  it('ignores a recipe that changes nothing', () => {
    edit('Nothing', (doc) => doc);
    expect(studio().save).toBe('saved');
    expect(studio().history.past).toHaveLength(0);
  });

  it('keeps view settings out of the undo history', () => {
    setTitle('Kept');
    setView({ surface: 'search', youtubeTheme: 'dark' });
    undoEdit();
    expect(titles()).toEqual(['']);
    expect(studio().project?.view).toMatchObject({ surface: 'search', youtubeTheme: 'dark' });
  });

  it('shows another variation when the visible one is deleted or undone away', () => {
    edit('Add', (doc) => ({
      ...doc,
      variations: [...doc.variations, createVariation(doc.variations, {})],
    }));
    const second = studio().project?.doc.variations[1]?.id ?? '';
    setView({ activeVariationId: second });
    edit('Delete', (doc) => removeVariation(doc, second));
    const [first] = studio().project?.doc.variations ?? [];
    expect(studio().project?.view.activeVariationId).toBe(first?.id);
  });
});

describe('the variation on the desk', () => {
  const ids = () => studio().project?.doc.variations.map(({ id }) => id) ?? [];
  const open = () => ids().indexOf(studio().project?.view.activeVariationId ?? '');
  const show = (index: number) => setView({ activeVariationId: ids()[index] ?? '' });
  const change = (index: number, title: string) =>
    edit('Change title', (doc) => updateVariation(doc, ids()[index] ?? '', { title }));
  const add = () => {
    edit('Add', (doc) => ({
      ...doc,
      variations: [...doc.variations, createVariation(doc.variations, {})],
    }));
    show(ids().length - 1);
  };

  beforeEach(() => {
    add();
    add();
    show(1);
  });

  it('is the one that was open before, once an added one is undone away', () => {
    add();
    expect(open()).toBe(3);
    undoEdit();
    expect(open()).toBe(1);
    redoEdit();
    expect(open()).toBe(3);
  });

  it('is the one that an undo or a redo changes', () => {
    change(1, 'New');
    show(2);
    undoEdit();
    expect(open()).toBe(1);
    show(0);
    edit('Delete', (doc) => removeVariation(doc, ids()[0] ?? ''));
    undoEdit();
    expect(open()).toBe(0);
  });

  it('stays when an undo changes something else', () => {
    edit('Change channel', (doc) => ({ ...doc, channel: { ...doc.channel, name: 'Other' } }));
    show(2);
    undoEdit();
    expect(open()).toBe(2);
    redoEdit();
    expect(open()).toBe(2);
  });

  it('hands over to its neighbor when it is deleted', () => {
    const [, , last] = ids();
    edit('Delete', (doc) => removeVariation(doc, ids()[1] ?? ''));
    expect(studio().project?.view.activeVariationId).toBe(last);
    edit('Delete', (doc) => removeVariation(doc, last ?? ''));
    expect(open()).toBe(0);
  });
});

describe('renameOpenProject', () => {
  it('trims the name and ignores an empty one', () => {
    renameOpenProject('  Launch video ');
    expect(studio().project?.name).toBe('Launch video');
    renameOpenProject('   ');
    expect(studio().project?.name).toBe('Launch video');
  });
});

describe('openProject', () => {
  it('opens a stored project and remembers it for the next visit', async () => {
    const repository = new MemoryRepository();
    setRepository(repository);
    const project = createProject({ name: 'Stored' });
    await repository.saveProject(project);
    await openProject(project.id);
    expect(studio()).toMatchObject({ status: 'ready', project: { name: 'Stored' } });
    expect(await repository.getLastProjectId()).toBe(project.id);
  });

  it.each([
    ['first', ['Slow', 'Quick']],
    ['last', ['Quick', 'Slow']],
  ])('shows the project asked for last when the slow one comes %s', async (_, order) => {
    const repository = new MemoryRepository();
    setRepository(repository);
    const projects = order.map((name) => createProject({ name }));
    for (const project of projects) await repository.saveProject(project);
    let arrive = () => undefined as void;
    const arrived = new Promise<void>((resolve) => (arrive = resolve));
    const read = repository.getProject.bind(repository);
    vi.spyOn(repository, 'getProject').mockImplementation(async (id) => {
      const project = await read(id);
      if (project?.name === 'Slow') await arrived;
      return project;
    });

    const opened = projects.map(({ id }) => openProject(id));
    await opened[order.indexOf('Quick')];
    arrive();
    await Promise.all(opened);
    expect(studio()).toMatchObject({ status: 'ready', project: { name: order[1] } });
  });

  it('says so when the project does not exist', async () => {
    setRepository(new MemoryRepository());
    await openProject('gone');
    expect(studio()).toMatchObject({ status: 'missing', project: null });
  });
});

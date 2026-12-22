import { beforeEach, describe, expect, it } from 'vitest';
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

  it('says so when the project does not exist', async () => {
    setRepository(new MemoryRepository());
    await openProject('gone');
    expect(studio()).toMatchObject({ status: 'missing', project: null });
  });
});

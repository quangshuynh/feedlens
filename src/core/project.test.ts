import { describe, expect, it } from 'vitest';
import {
  activeVariation,
  assetIdsIn,
  createListedVideo,
  createProject,
  createVariation,
  duplicateProject,
  duplicateVariation,
  isBlank,
  moveVariation,
  nextVariationName,
  refsInDoc,
  removeVariation,
} from './project';
import type { Variation } from './types';

function variations(count: number): Variation[] {
  const list: Variation[] = [];
  for (let index = 0; index < count; index += 1) list.push(createVariation(list));
  return list;
}

const names = (list: readonly Variation[]) => list.map((item) => item.name).join('');

describe('variations', () => {
  it('are lettered, reusing gaps, and keep going after Z', () => {
    const [a, , c] = variations(3) as [Variation, Variation, Variation];
    expect(nextVariationName([a, c])).toBe('B');
    expect(nextVariationName(variations(26))).toBe('Variation');
    expect(new Set(variations(30).map((item) => item.name)).size).toBe(30);
  });

  it('duplicate next to the original with the next free letter', () => {
    const { doc } = createProject({ name: 'P', doc: { variations: variations(3) } });
    const [next, copy] = duplicateVariation(doc, doc.variations[0]!.id)!;
    expect(names(next.variations)).toBe('ADBC');
    expect(copy.id).not.toBe(doc.variations[0]!.id);
    expect(duplicateVariation(doc, 'missing')).toBeNull();
  });

  it('move within bounds only', () => {
    const { doc } = createProject({ name: 'P', doc: { variations: variations(3) } });
    expect(names(moveVariation(doc, 0, 2).variations)).toBe('BCA');
    expect(moveVariation(doc, 0, 3)).toBe(doc);
  });

  it('never leave a project with nothing to edit', () => {
    const { doc } = createProject({ name: 'P' });
    const result = removeVariation(doc, doc.variations[0]!.id);
    expect(result.variations).toHaveLength(1);
    expect(result.variations[0]!.id).not.toBe(doc.variations[0]!.id);
  });
});

describe('projects', () => {
  it('start blank and stop being blank once edited', () => {
    const project = createProject({ name: 'P' });
    expect(isBlank(project)).toBe(true);
    project.doc.variations[0] = { ...project.doc.variations[0]!, title: 'Hello' };
    expect(isBlank(project)).toBe(false);
  });

  it('duplicate under a new name and identity', () => {
    const project = createProject({ name: 'Lens' });
    const copy = duplicateProject(project, ['Lens', 'Lens copy']);
    expect(copy.name).toBe('Lens copy 2');
    expect(copy.id).not.toBe(project.id);
    expect(copy.doc).toEqual(project.doc);
  });

  it('fall back to the first variation when the active one is gone', () => {
    const project = createProject({ name: 'P', doc: { variations: variations(2) } });
    project.view.activeVariationId = 'gone';
    expect(activeVariation(project)).toBe(project.doc.variations[0]);
  });

  it('list every stored image they use, but not bundled samples', () => {
    const project = createProject({
      name: 'P',
      doc: {
        channel: { name: 'Me', verified: false, avatar: 'asset:face', subscribers: 1 },
        competitors: {
          position: 0,
          videos: [
            createListedVideo({ thumbnail: 'sample:gaming/one' }),
            createListedVideo({
              thumbnail: 'asset:rival',
              channel: { name: 'R', verified: true, avatar: 'asset:face' },
            }),
          ],
        },
      },
    });
    expect([...assetIdsIn(refsInDoc(project.doc))].sort()).toEqual(['face', 'rival']);
  });
});

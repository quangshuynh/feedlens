import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createListedVideo, createProject, createVariation } from '@/core/project';
import type { Asset, Collection } from '@/core/types';
import { StorageError } from './errors';
import { getRepository, OPEN_TIMEOUT_MS, openRepository, setRepository } from './index';
import { DATABASE_NAME, IndexedDbRepository } from './indexedDbRepository';
import { MemoryRepository } from './memoryRepository';
import type { Repository } from './repository';

function asset(id: string): Asset {
  return {
    id,
    name: id,
    mime: 'image/png',
    width: 2,
    height: 1,
    data: new Uint8Array([1, 2]).buffer,
  };
}

function projectUsing(id: string, assetId: string, updatedAt = 1) {
  const thumbnail = {
    ref: `asset:${assetId}` as const,
    fileName: 'a.png',
    mime: 'image/png',
    bytes: 2,
    width: 2,
    height: 1,
  };
  const project = createProject({
    name: id,
    doc: { variations: [createVariation([], { thumbnail })] },
  });
  return { ...project, id, updatedAt };
}

const implementations: [string, () => Repository][] = [
  ['IndexedDbRepository', () => new IndexedDbRepository()],
  ['MemoryRepository', () => new MemoryRepository()],
];

describe.each(implementations)('%s', (_, create) => {
  let repository: Repository;

  beforeEach(async () => {
    repository = create();
    await repository.clear();
  });

  it('saves, lists and deletes projects, most recent first', async () => {
    const older = projectUsing('older', 'x', 10);
    const newer = projectUsing('newer', 'x', 20);
    await repository.saveProject(older);
    await repository.saveProject(newer);

    expect(await repository.getProject('older')).toEqual(older);
    expect((await repository.listProjects()).projects.map((item) => item.id)).toEqual([
      'newer',
      'older',
    ]);

    await repository.deleteProject('newer');
    expect(await repository.getProject('newer')).toBeNull();
  });

  it('keeps image bytes intact', async () => {
    await repository.saveAsset(asset('pixels'));
    const stored = await repository.getAsset('pixels');
    expect([...new Uint8Array(stored!.data)]).toEqual([1, 2]);
    expect(await repository.getAsset('missing')).toBeNull();
  });

  it('removes only images that nothing uses', async () => {
    const collection: Collection = {
      id: 'c',
      name: 'Rivals',
      createdAt: 1,
      updatedAt: 1,
      videos: [createListedVideo({ thumbnail: 'asset:in-collection' })],
    };
    await Promise.all(
      ['in-project', 'in-collection', 'orphan'].map((id) => repository.saveAsset(asset(id))),
    );
    await repository.saveProject(projectUsing('p', 'in-project'));
    await repository.saveCollection(collection);

    expect(await repository.removeUnusedAssets({ olderThan: 0 })).toBe(0);
    expect(await repository.removeUnusedAssets({ keep: new Set(['orphan']) })).toBe(0);
    expect(await repository.removeUnusedAssets({ only: new Set(['in-project', 'x']) })).toBe(0);
    expect(await repository.removeUnusedAssets()).toBe(1);
    expect(await repository.getAsset('orphan')).toBeNull();
    expect(await repository.getAsset('in-project')).not.toBeNull();
    expect(await repository.getAsset('in-collection')).not.toBeNull();
  });

  it('remembers the last project and forgets everything on clear', async () => {
    await repository.saveProject(projectUsing('p', 'x'));
    await repository.setLastProjectId('p');
    expect(await repository.getLastProjectId()).toBe('p');

    await repository.clear();
    expect(await repository.getLastProjectId()).toBeNull();
    expect((await repository.listProjects()).projects).toEqual([]);
  });
});

describe('damaged records', () => {
  it('are reported instead of breaking the project list', async () => {
    const repository = new IndexedDbRepository();
    await repository.clear();
    await repository.saveProject(projectUsing('good', 'x'));
    const db = await openDB(DATABASE_NAME);
    await db.put('projects', { id: 'bad', doc: 'garbage' });
    db.close();

    const listing = await repository.listProjects();
    expect(listing.projects.map((item) => item.id)).toEqual(['good']);
    expect(listing.damagedIds).toEqual(['bad']);
  });

  it('do not get in the way of a clean-up, which keeps the images they mention', async () => {
    const repository = new IndexedDbRepository();
    await repository.clear();
    await repository.saveAsset(asset('orphan'));
    await repository.saveAsset(asset('mentioned'));
    const db = await openDB(DATABASE_NAME);
    await db.put('projects', { id: 'bad', doc: { variations: 'asset:mentioned' } });
    db.close();

    expect(await repository.removeUnusedAssets()).toBe(1);
    expect(await repository.getAsset('orphan')).toBeNull();
    expect(await repository.getAsset('mentioned')).not.toBeNull();
  });
});

describe('storage problems', () => {
  afterEach(() => setRepository(null));

  it('explains a full disk in plain language', async () => {
    const repository = new IndexedDbRepository();
    await repository.open();
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const failure = await repository
      .saveProject(projectUsing('p', 'x'))
      .catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(StorageError);
    expect(failure).toMatchObject({ problem: 'quota' });
    expect((failure as StorageError).message).toContain('Export this project');
  });

  it('falls back to memory when the browser blocks IndexedDB', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    const repository = await openRepository();
    expect(repository.persistent).toBe(false);
    await repository.saveProject(projectUsing('p', 'x'));
    expect(await repository.getProject('p')).not.toBeNull();
  });

  it('waits for a slow browser, and gives up on one that never answers', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(IndexedDbRepository.prototype, 'open').mockReturnValue(new Promise(() => {}));
    vi.useFakeTimers();
    try {
      const settled = vi.fn();
      const opening = openRepository();
      void opening.then(settled);
      await vi.advanceTimersByTimeAsync(OPEN_TIMEOUT_MS - 1);
      expect(settled).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect((await opening).persistent).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shares one repository across the app', async () => {
    setRepository(new MemoryRepository());
    expect(await getRepository()).toBe(await getRepository());
  });
});

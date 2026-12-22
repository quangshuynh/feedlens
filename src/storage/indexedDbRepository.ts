import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { normalizeCollection, normalizeProject } from '@/core/normalize';
import { assetIdsIn, refsInDoc, refsInVideos } from '@/core/project';
import type { Asset, Collection, Project } from '@/core/types';
import { toStorageError } from './errors';
import {
  byMostRecent,
  type CleanUpOptions,
  type ProjectListing,
  type Repository,
} from './repository';

export const DATABASE_NAME = 'feedlens';
const DATABASE_VERSION = 1;
const LAST_PROJECT = 'lastProjectId';

interface FeedLensSchema extends DBSchema {
  projects: { key: string; value: Project };
  collections: { key: string; value: Collection };
  assets: { key: string; value: Asset & { storedAt: number }; indexes: { storedAt: number } };
  meta: { key: string; value: string };
}

type Database = IDBPDatabase<FeedLensSchema>;

/** Persists everything in the browser's IndexedDB. */
export class IndexedDbRepository implements Repository {
  readonly persistent = true;
  private connection: Promise<Database> | null = null;

  /** Opens the database, creating it on first use. Rejects when the browser blocks it. */
  async open(): Promise<void> {
    await this.run((db) => db.count('projects'));
  }

  private connect(): Promise<Database> {
    this.connection ??= openDB<FeedLensSchema>(DATABASE_NAME, DATABASE_VERSION, {
      upgrade(db) {
        db.createObjectStore('projects', { keyPath: 'id' });
        db.createObjectStore('collections', { keyPath: 'id' });
        db.createObjectStore('assets', { keyPath: 'id' }).createIndex('storedAt', 'storedAt');
        db.createObjectStore('meta');
      },
      // Let a newer version of the app in another tab upgrade the database.
      blocking: (_current, _blocked, event) => {
        (event.target as IDBDatabase | null)?.close();
        this.connection = null;
      },
      terminated: () => {
        this.connection = null;
      },
    });
    return this.connection;
  }

  /**
   * Runs an operation, reconnecting once if the browser dropped the connection. Safari does
   * this to pages that have been in the background.
   */
  private async run<T>(operation: (db: Database) => Promise<T>): Promise<T> {
    try {
      return await operation(await this.connect());
    } catch (error) {
      const failure = toStorageError(error);
      if (failure.problem === 'quota') throw failure;
      this.connection = null;
      try {
        return await operation(await this.connect());
      } catch (retryError) {
        this.connection = null;
        throw toStorageError(retryError);
      }
    }
  }

  async listProjects(): Promise<ProjectListing> {
    const records = await this.run((db) => db.getAll('projects'));
    const listing: ProjectListing = { projects: [], damagedIds: [] };
    for (const item of records) {
      try {
        listing.projects.push(normalizeProject(item));
      } catch {
        listing.damagedIds.push(String(item.id));
      }
    }
    listing.projects.sort(byMostRecent);
    return listing;
  }

  async getProject(id: string): Promise<Project | null> {
    const item = await this.run((db) => db.get('projects', id));
    return item ? normalizeProject(item) : null;
  }

  async saveProject(project: Project): Promise<void> {
    await this.run((db) => db.put('projects', project));
  }

  async deleteProject(id: string): Promise<void> {
    await this.run((db) => db.delete('projects', id));
  }

  async listCollections(): Promise<Collection[]> {
    const records = await this.run((db) => db.getAll('collections'));
    return records
      .flatMap((item) => {
        try {
          return [normalizeCollection(item)];
        } catch {
          return [];
        }
      })
      .sort(byMostRecent);
  }

  async saveCollection(collection: Collection): Promise<void> {
    await this.run((db) => db.put('collections', collection));
  }

  async deleteCollection(id: string): Promise<void> {
    await this.run((db) => db.delete('collections', id));
  }

  async getAsset(id: string): Promise<Asset | null> {
    return (await this.run((db) => db.get('assets', id))) ?? null;
  }

  async saveAsset(asset: Asset): Promise<void> {
    await this.run((db) => db.put('assets', { ...asset, storedAt: Date.now() }));
  }

  async removeUnusedAssets({ olderThan = Date.now(), keep }: CleanUpOptions = {}): Promise<number> {
    return this.run(async (db) => {
      const transaction = db.transaction(['projects', 'collections', 'assets'], 'readwrite');
      const [projects, collections, candidates] = await Promise.all([
        transaction.objectStore('projects').getAll(),
        transaction.objectStore('collections').getAll(),
        transaction
          .objectStore('assets')
          .index('storedAt')
          .getAllKeys(IDBKeyRange.upperBound(olderThan)),
      ]);
      const used = new Set<string>(keep);
      for (const { doc } of projects) assetIdsIn(refsInDoc(doc)).forEach((id) => used.add(id));
      for (const { videos } of collections) {
        assetIdsIn(refsInVideos(videos)).forEach((id) => used.add(id));
      }
      const unused = candidates.filter((id) => !used.has(id));
      await Promise.all(unused.map((id) => transaction.objectStore('assets').delete(id)));
      await transaction.done;
      return unused.length;
    });
  }

  async getLastProjectId(): Promise<string | null> {
    return (await this.run((db) => db.get('meta', LAST_PROJECT))) ?? null;
  }

  async setLastProjectId(id: string | null): Promise<void> {
    await this.run(async (db) => {
      if (id === null) await db.delete('meta', LAST_PROJECT);
      else await db.put('meta', id, LAST_PROJECT);
    });
  }

  async clear(): Promise<void> {
    await this.run(async (db) => {
      const stores = ['projects', 'collections', 'assets', 'meta'] as const;
      const transaction = db.transaction(stores, 'readwrite');
      await Promise.all(stores.map((store) => transaction.objectStore(store).clear()));
      await transaction.done;
    });
  }
}

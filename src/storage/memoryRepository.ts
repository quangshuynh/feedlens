import { assetIdsIn, refsInDoc, refsInVideos } from '@/core/project';
import type { Asset, Collection, Project } from '@/core/types';
import {
  byMostRecent,
  type CleanUpOptions,
  type ProjectListing,
  type Repository,
} from './repository';

/** Keeps everything in memory. Used when the browser blocks storage, and in tests. */
export class MemoryRepository implements Repository {
  readonly persistent = false;
  private projects = new Map<string, Project>();
  private collections = new Map<string, Collection>();
  private assets = new Map<string, Asset & { storedAt: number }>();
  private lastProjectId: string | null = null;

  listProjects(): Promise<ProjectListing> {
    return Promise.resolve({
      projects: [...this.projects.values()].sort(byMostRecent),
      damagedIds: [],
    });
  }

  getProject(id: string) {
    return Promise.resolve(this.projects.get(id) ?? null);
  }

  saveProject(project: Project) {
    this.projects.set(project.id, project);
    return Promise.resolve();
  }

  deleteProject(id: string) {
    this.projects.delete(id);
    return Promise.resolve();
  }

  listCollections() {
    return Promise.resolve([...this.collections.values()].sort(byMostRecent));
  }

  saveCollection(collection: Collection) {
    this.collections.set(collection.id, collection);
    return Promise.resolve();
  }

  deleteCollection(id: string) {
    this.collections.delete(id);
    return Promise.resolve();
  }

  getAsset(id: string): Promise<Asset | null> {
    return Promise.resolve(this.assets.get(id) ?? null);
  }

  saveAsset(asset: Asset) {
    this.assets.set(asset.id, { ...asset, storedAt: Date.now() });
    return Promise.resolve();
  }

  removeUnusedAssets({ olderThan = Date.now(), keep = new Set() }: CleanUpOptions = {}) {
    const used = new Set([
      ...keep,
      ...[...this.projects.values()].flatMap(({ doc }) => [...assetIdsIn(refsInDoc(doc))]),
      ...[...this.collections.values()].flatMap(({ videos }) => [
        ...assetIdsIn(refsInVideos(videos)),
      ]),
    ]);
    const unused = [...this.assets.values()].filter(
      (asset) => !used.has(asset.id) && asset.storedAt <= olderThan,
    );
    unused.forEach((asset) => this.assets.delete(asset.id));
    return Promise.resolve(unused.length);
  }

  getLastProjectId() {
    return Promise.resolve(this.lastProjectId);
  }

  setLastProjectId(id: string | null) {
    this.lastProjectId = id;
    return Promise.resolve();
  }

  clear() {
    this.projects.clear();
    this.collections.clear();
    this.assets.clear();
    this.lastProjectId = null;
    return Promise.resolve();
  }
}

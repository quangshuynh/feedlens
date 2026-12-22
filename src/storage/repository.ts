import type { Asset, Collection, Project } from '@/core/types';

export interface ProjectListing {
  /** Most recently edited first. */
  projects: Project[];
  /** Records that exist but cannot be read, so the interface can offer to remove them. */
  damagedIds: string[];
}

/** Where projects, collections and images live. All methods reject with a `StorageError`. */
export interface Repository {
  /** False when work only lasts until the page is closed. */
  readonly persistent: boolean;

  listProjects(): Promise<ProjectListing>;
  getProject(id: string): Promise<Project | null>;
  saveProject(project: Project): Promise<void>;
  deleteProject(id: string): Promise<void>;

  listCollections(): Promise<Collection[]>;
  saveCollection(collection: Collection): Promise<void>;
  deleteCollection(id: string): Promise<void>;

  getAsset(id: string): Promise<Asset | null>;
  saveAsset(asset: Asset): Promise<void>;
  /** Removes stored images that no project or collection uses. Returns how many were removed. */
  removeUnusedAssets(options?: CleanUpOptions): Promise<number>;

  getLastProjectId(): Promise<string | null>;
  setLastProjectId(id: string | null): Promise<void>;

  /** Deletes everything FeedLens has stored. */
  clear(): Promise<void>;
}

export interface CleanUpOptions {
  /** Looks at these images only, instead of at all of them. */
  only?: ReadonlySet<string>;
  /** Leaves images alone that were stored after this moment. */
  olderThan?: number;
  /** Images that something outside storage still needs, such as the undo history. */
  keep?: ReadonlySet<string>;
}

export function byMostRecent(a: { updatedAt: number }, b: { updatedAt: number }): number {
  return b.updatedAt - a.updatedAt;
}

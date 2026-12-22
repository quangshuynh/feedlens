import { IndexedDbRepository } from './indexedDbRepository';
import { MemoryRepository } from './memoryRepository';
import type { Repository } from './repository';

export { StorageError, toStorageError } from './errors';
export type { ProjectListing, Repository } from './repository';

/**
 * Some browsers leave the request pending forever instead of rejecting it. A busy computer can
 * need several seconds, though, and giving up on it early would look like lost projects.
 */
export const OPEN_TIMEOUT_MS = 10_000;

/** Opens browser storage, or falls back to memory so the app stays usable without it. */
export async function openRepository(): Promise<Repository> {
  const repository = new IndexedDbRepository();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Opening storage timed out.')), OPEN_TIMEOUT_MS);
    });
    await Promise.race([repository.open(), timeout]);
    return repository;
  } catch (error) {
    console.warn('FeedLens is running without saved storage.', error);
    return new MemoryRepository();
  } finally {
    clearTimeout(timer);
  }
}

let current: Promise<Repository> | null = null;

export function getRepository(): Promise<Repository> {
  current ??= openRepository();
  return current;
}

/** Replaces the shared repository. Intended for tests. */
export function setRepository(repository: Repository | null): void {
  current = repository && Promise.resolve(repository);
}

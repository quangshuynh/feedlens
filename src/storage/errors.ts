export type StorageProblem = 'quota' | 'unavailable' | 'unknown';

export class StorageError extends Error {
  override name = 'StorageError';
  readonly problem: StorageProblem;

  constructor(problem: StorageProblem, message: string, options?: ErrorOptions) {
    super(message, options);
    this.problem = problem;
  }
}

const MESSAGES: Record<StorageProblem, string> = {
  quota:
    'Your browser has run out of storage for this site. Export this project to a file, then delete projects you no longer need.',
  unavailable:
    'Your browser is not letting FeedLens save. Export this project to a file so you do not lose it.',
  unknown: 'FeedLens could not save to your browser. Export this project to a file to be safe.',
};

/** Browsers disagree on error types, so match on every name used for a full disk or quota. */
export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error;
  const name = error instanceof Error || error instanceof DOMException ? error.name : '';
  const problem: StorageProblem = /quota/i.test(name)
    ? 'quota'
    : /^(InvalidStateError|SecurityError|NotAllowedError|NotFoundError)$/.test(name)
      ? 'unavailable'
      : 'unknown';
  return new StorageError(problem, MESSAGES[problem], { cause: error });
}

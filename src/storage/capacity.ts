export interface StorageDetails {
  /** What this site uses, or null when the browser does not say. */
  usedBytes: number | null;
  /** Whether the browser promised not to clear this site by itself. Null when it cannot. */
  kept: boolean | null;
}

// Older browsers and insecure addresses leave out parts of this interface, or all of it.
const manager = () => navigator.storage as Partial<StorageManager> | undefined;

export async function describeStorage(): Promise<StorageDetails> {
  const [estimate, kept] = await Promise.all([
    manager()
      ?.estimate?.()
      .catch(() => null),
    manager()
      ?.persisted?.()
      .catch(() => null),
  ]);
  return { usedBytes: estimate?.usage ?? null, kept: kept ?? null };
}

/** Browsers decide this on their own terms, and some ask the person first. */
export async function askToKeepStorage(): Promise<boolean> {
  return (
    (await manager()
      ?.persist?.()
      .catch(() => false)) ?? false
  );
}

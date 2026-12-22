const LOCK = 'feedlens-tab';

let joined: Promise<void> | null = null;

/** Holds a lock that all tabs share. Browsers release it when a tab closes, even after a crash. */
function join(): Promise<void> {
  joined ??= new Promise((resolve, reject) => {
    navigator.locks
      .request(LOCK, { mode: 'shared' }, () => {
        resolve();
        return new Promise<void>(() => undefined);
      })
      .catch(reject);
  });
  return joined;
}

/** Whether FeedLens is open in this tab only. False when the browser cannot tell. */
export async function isOnlyTab(): Promise<boolean> {
  try {
    await join();
    const { held = [] } = await navigator.locks.query();
    return held.filter(({ name }) => name === LOCK).length === 1;
  } catch {
    return false;
  }
}

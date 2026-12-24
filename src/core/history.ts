/** Snapshot-based undo history. Snapshots share structure, so keeping many of them is cheap. */
export interface HistoryEntry<T> {
  state: T;
  /** What the change that followed this snapshot did, for example "Edit title". */
  label: string;
}

export interface History<T> {
  past: HistoryEntry<T>[];
  future: HistoryEntry<T>[];
  /** Identifies a run of related edits, such as typing in one field, that undo together. */
  mergeKey: string | null;
  mergedAt: number;
}

export const HISTORY_LIMIT = 100;
const MERGE_WINDOW_MS = 1_200;

export function emptyHistory<T>(): History<T> {
  return { past: [], future: [], mergeKey: null, mergedAt: 0 };
}

/** Records that `previous` was replaced. Rapid edits sharing a merge key become one step. */
export function record<T>(
  history: History<T>,
  previous: T,
  label: string,
  mergeKey: string | null = null,
  now = Date.now(),
): History<T> {
  const continues =
    mergeKey !== null &&
    mergeKey === history.mergeKey &&
    history.past.length > 0 &&
    now - history.mergedAt < MERGE_WINDOW_MS;
  return {
    past: continues
      ? history.past
      : [...history.past, { state: previous, label }].slice(-HISTORY_LIMIT),
    future: [],
    mergeKey,
    mergedAt: now,
  };
}

export interface HistoryStep<T> {
  history: History<T>;
  state: T;
  label: string;
}

export function undo<T>(history: History<T>, present: T): HistoryStep<T> | null {
  const entry = history.past.at(-1);
  if (!entry) return null;
  return {
    state: entry.state,
    label: entry.label,
    history: {
      past: history.past.slice(0, -1),
      future: [{ state: present, label: entry.label }, ...history.future],
      mergeKey: null,
      mergedAt: 0,
    },
  };
}

export function redo<T>(history: History<T>, present: T): HistoryStep<T> | null {
  const [entry, ...future] = history.future;
  if (!entry) return null;
  return {
    state: entry.state,
    label: entry.label,
    history: {
      past: [...history.past, { state: present, label: entry.label }],
      future,
      mergeKey: null,
      mergedAt: 0,
    },
  };
}

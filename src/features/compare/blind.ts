import { reshuffled } from '@/core/random';

/**
 * A blind comparison: names are hidden and the order changes after every pick, so neither a
 * favorite nor the first position gets an advantage. It records what the person at the screen
 * picked, and nothing else.
 */
export interface BlindTest {
  order: readonly string[];
  picks: Readonly<Record<string, number>>;
  rounds: number;
  revealed: boolean;
}

export function startBlindTest(ids: readonly string[]): BlindTest {
  return { order: reshuffled(ids), picks: {}, rounds: 0, revealed: false };
}

export function recordPick(test: BlindTest, id: string): BlindTest {
  return {
    ...test,
    picks: { ...test.picks, [id]: (test.picks[id] ?? 0) + 1 },
    rounds: test.rounds + 1,
    order: reshuffled(test.order),
  };
}

/** Puts candidates in the hidden order. Candidates added during a test come last. */
export function inBlindOrder<T extends { id: string }>(items: readonly T[], test: BlindTest): T[] {
  const place = (id: string) => {
    const index = test.order.indexOf(id);
    return index < 0 ? test.order.length : index;
  };
  return items.toSorted((a, b) => place(a.id) - place(b.id));
}

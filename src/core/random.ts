export type RandomSource = () => number;

/** Small seeded generator (mulberry32), so a shuffled arrangement can be reproduced. */
export function seededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function createSeed(): number {
  return Math.floor(Math.random() * 0xffffffff);
}

/** Fisher-Yates. Returns a new array. */
export function shuffled<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other] as T, result[index] as T];
  }
  return result;
}

/** Like `shuffled`, but guarantees a visible change whenever one is possible. */
export function reshuffled<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
  if (items.length < 2) return [...items];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const result = shuffled(items, random);
    if (result.some((item, index) => item !== items[index])) return result;
  }
  return [...items.slice(1), items[0] as T];
}

/** Picks a slot in `[0, count)` other than `current`. */
export function differentIndex(
  count: number,
  current: number,
  random: RandomSource = Math.random,
): number {
  if (count < 2) return 0;
  const pick = Math.floor(random() * (count - 1));
  return pick >= current ? pick + 1 : pick;
}

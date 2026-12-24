const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

/** Splits text into the characters a reader sees, so an emoji sequence counts once. */
export function graphemes(text: string): string[] {
  if (!segmenter) return Array.from(text);
  return Array.from(segmenter.segment(text), (part) => part.segment);
}

export function countCharacters(text: string): number {
  return graphemes(text).length;
}

/**
 * Finds the longest prefix that satisfies `fits`, cutting only between visible characters.
 * `fits` must be monotonic: once a prefix is too long, every longer one is too.
 */
export function longestFittingPrefix(text: string, fits: (candidate: string) => boolean): string {
  const parts = graphemes(text);
  let low = 0;
  let high = parts.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(parts.slice(0, middle).join(''))) low = middle;
    else high = middle - 1;
  }
  return parts.slice(0, low).join('');
}

/** Turns a name into a safe, readable file name segment. */
export function toFileName(text: string, fallback = 'untitled'): string {
  const slug = text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return slug || fallback;
}

/**
 * Appends " 2", " 3" and so on until the name is not already taken. Counting goes on from a number
 * that was appended before, but "Episode 12" keeps the one that belongs to it.
 */
export function uniqueName(base: string, taken: readonly string[]): string {
  const used = new Set(taken.map((name) => name.trim().toLowerCase()));
  if (!used.has(base.trim().toLowerCase())) return base;
  const unnumbered = base.replace(/\s+\d+$/, '');
  const stem = used.has(unnumbered.toLowerCase()) ? unnumbered : base;
  for (let suffix = 2; ; suffix += 1) {
    const candidate = `${stem} ${suffix}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}

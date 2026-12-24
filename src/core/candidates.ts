import type { CompareBy, LabSettings, Thumbnail, Variation } from './types';

/** One thing being compared in the lab: a thumbnail and title pair with a label. */
export interface Candidate {
  id: string;
  label: string;
  title: string;
  thumbnail: Thumbnail | null;
}

export const MAX_COMBINATIONS = 24;

type Distinct = Variation & { names: string };

/**
 * The first variation for each distinct value, so repeats are compared only once. `names` lists
 * everyone who shares the value.
 */
function distinctBy(variations: readonly Variation[], key: (item: Variation) => string) {
  const found = new Map<string, Distinct>();
  for (const variation of variations) {
    const value = key(variation);
    const first = found.get(value);
    if (first) first.names += `, ${variation.name}`;
    else found.set(value, { ...variation, names: variation.name });
  }
  return [...found.values()];
}

const thumbnailKey = (variation: Variation) => variation.thumbnail?.ref ?? '';
const titleKey = (variation: Variation) => variation.title.trim();

/** The titles view always lists titles, whatever the other views compare. */
export const comparedIn = ({ view, compareBy }: LabSettings): CompareBy =>
  view === 'titles' ? 'titles' : compareBy;

export function buildCandidates(
  variations: readonly Variation[],
  compareBy: CompareBy,
  sharedVariationId: string | null,
): Candidate[] {
  const shared =
    variations.find((variation) => variation.id === sharedVariationId) ?? variations[0];
  if (!shared) return [];

  switch (compareBy) {
    case 'variations':
      return variations.map(({ id, name, title, thumbnail }) => ({
        id,
        label: name,
        title,
        thumbnail,
      }));
    case 'thumbnails':
      return distinctBy(variations, thumbnailKey).map(({ id, names, thumbnail }) => ({
        id: `thumbnail-${id}`,
        label: names,
        title: shared.title,
        thumbnail,
      }));
    case 'titles':
      return distinctBy(variations, titleKey).map(({ id, names, title }) => ({
        id: `title-${id}`,
        label: names,
        title,
        thumbnail: shared.thumbnail,
      }));
    case 'combinations': {
      const titles = distinctBy(variations, titleKey);
      return distinctBy(variations, thumbnailKey)
        .flatMap((image) =>
          titles.map((text) => ({
            id: `${image.id}-${text.id}`,
            label: `${image.name} image, ${text.name} title`,
            title: text.title,
            thumbnail: image.thumbnail,
          })),
        )
        .slice(0, MAX_COMBINATIONS);
    }
  }
}

/** Says why several variations lead to fewer pictures than expected, if they do. */
export function comparisonNote(
  variations: readonly Variation[],
  compareBy: CompareBy,
): string | null {
  if (variations.length < 2) return null;
  const thumbnails = distinctBy(variations, thumbnailKey).length;
  const titles = distinctBy(variations, titleKey).length;
  const combinations = thumbnails * titles;
  if (compareBy === 'thumbnails' && thumbnails === 1) {
    return 'All variations use the same thumbnail.';
  }
  if (compareBy === 'titles' && titles === 1) return 'All variations have the same title.';
  if (compareBy === 'combinations' && combinations === 1) {
    return 'All variations have the same thumbnail and title.';
  }
  if (compareBy === 'combinations' && combinations > MAX_COMBINATIONS) {
    return `Showing the first ${MAX_COMBINATIONS} of ${combinations} combinations.`;
  }
  return null;
}

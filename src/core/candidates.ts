import type { CompareBy, LabSettings, Thumbnail, Variation } from './types';

/** One thing being compared in the lab: a thumbnail and title pair with a label. */
export interface Candidate {
  id: string;
  label: string;
  title: string;
  thumbnail: Thumbnail | null;
}

export const MAX_COMBINATIONS = 24;

/** Keeps the first variation for each distinct value, so repeats are compared only once. */
function distinctBy(variations: readonly Variation[], key: (item: Variation) => string) {
  const seen = new Set<string>();
  return variations.filter((variation) => {
    const value = key(variation);
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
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
      return distinctBy(variations, thumbnailKey).map(({ id, name, thumbnail }) => ({
        id: `thumbnail-${id}`,
        label: name,
        title: shared.title,
        thumbnail,
      }));
    case 'titles':
      return distinctBy(variations, titleKey).map(({ id, name, title }) => ({
        id: `title-${id}`,
        label: name,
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

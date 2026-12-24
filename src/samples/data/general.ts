import type { SampleArtKey, SampleCollection, SampleVideo } from '../types';
import { automotive } from './automotive';
import { documentary } from './documentary';
import { education } from './education';
import { entertainment } from './entertainment';
import { essays } from './essays';
import { finance } from './finance';
import { gaming } from './gaming';
import { lifestyle } from './lifestyle';
import { technology } from './technology';

const library = new Map<SampleArtKey, SampleVideo>(
  [
    automotive,
    technology,
    gaming,
    education,
    finance,
    documentary,
    lifestyle,
    essays,
    entertainment,
  ]
    .flatMap((collection) => collection.videos)
    .map((video) => [video.key, video]),
);

/** In feed order, so loud and quiet frames alternate. */
const PICKS: SampleArtKey[] = [
  'gaming/voxel-castle',
  'essays/empty-pool',
  'technology/folding-phone',
  'entertainment/big-red-button',
  'documentary/last-keeper',
  'finance/five-dollar-coffee',
  'lifestyle/first-loaf',
  'education/you-are-here',
  'automotive/mountain-road',
  'entertainment/worlds-hottest',
  'education/letra-enye',
  'technology/silent-pc',
];

export const general: SampleCollection = {
  id: 'general',
  name: 'General',
  summary: 'A mix from every category, close to an ordinary home page.',
  videos: PICKS.flatMap((key) => library.get(key) ?? []),
};

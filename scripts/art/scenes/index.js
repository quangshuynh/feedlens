import { automotive } from './automotive.js';
import { avatars } from './avatars.js';
import { documentary } from './documentary.js';
import { education } from './education.js';
import { entertainment } from './entertainment.js';
import { essays } from './essays.js';
import { finance } from './finance.js';
import { gaming } from './gaming.js';
import { lifestyle } from './lifestyle.js';
import { project } from './project.js';
import { stills } from './stills.js';
import { technology } from './technology.js';
import { uploads } from './uploads.js';

/** Every image FeedLens bundles, keyed by its path under src/samples/art. */
export const scenes = {
  ...project,
  ...uploads,
  ...stills,
  ...avatars,
  ...automotive,
  ...technology,
  ...gaming,
  ...education,
  ...finance,
  ...documentary,
  ...lifestyle,
  ...essays,
  ...entertainment,
};

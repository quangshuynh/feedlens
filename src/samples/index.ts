import { createId } from '@/core/ids';
import { createProject, createVariation } from '@/core/project';
import type { ListedVideo, Project, ProjectDoc, ProjectView, Variation } from '@/core/types';
import { sampleRef } from './art';
import { automotive } from './data/automotive';
import { channels } from './data/channels';
import { documentary } from './data/documentary';
import { education } from './data/education';
import { entertainment } from './data/entertainment';
import { essays } from './data/essays';
import { finance } from './data/finance';
import { gaming } from './data/gaming';
import { general } from './data/general';
import { lifestyle } from './data/lifestyle';
import { technology } from './data/technology';
import { uploads } from './data/uploads';
import type { SampleCollection } from './types';

/** Sets of fictional competing videos. The general mix comes first because it suits everyone. */
export const SAMPLE_COLLECTIONS: readonly SampleCollection[] = [
  general,
  automotive,
  technology,
  gaming,
  education,
  finance,
  documentary,
  lifestyle,
  essays,
  entertainment,
];

function channelOf(key: string): ListedVideo['channel'] {
  const { name, verified } = channels[key] ?? { name: 'Sample channel', verified: false };
  return { name, verified, avatar: sampleRef(`avatars/${key}`) };
}

/** Turns bundled samples into ordinary videos that can be edited like any other. */
export function toListedVideos({ videos }: Pick<SampleCollection, 'videos'>): ListedVideo[] {
  return videos.map(({ key, title, channel, ...stats }) => ({
    ...stats,
    id: createId(),
    title,
    channel: channelOf(channel),
    thumbnail: sampleRef(key),
  }));
}

/** The videos around a new project, so the first thumbnail lands in a feed that looks real. */
export function starterDoc(): Pick<ProjectDoc, 'competitors' | 'uploads'> {
  return {
    competitors: { videos: toListedVideos(general), position: 1 },
    uploads: { videos: toListedVideos(uploads), position: 0 },
  };
}

export const SAMPLE_PROJECT_ID = 'sample';

/** Three honest attempts at packaging one video. `bytes` is checked against the files in a test. */
export const SAMPLE_VARIATIONS = [
  {
    file: 'lens-price',
    bytes: 112_482,
    title: 'I Restored a $12 Camera Lens and It Beat My New One',
  },
  {
    file: 'lens-split',
    bytes: 117_304,
    title: 'This $12 Lens Was Full of Fungus. Then I Cleaned It.',
  },
  { file: 'lens-quiet', bytes: 113_254, title: 'The Best Lens I Own Cost $12' },
] as const;

/** A finished example from a fictional channel that restores old things. */
export function sampleProject(view: Partial<ProjectView>): Project {
  const variations: Variation[] = [];
  for (const { file, bytes, title } of SAMPLE_VARIATIONS) {
    const thumbnail = {
      ref: sampleRef(`project/${file}`),
      fileName: `${file}.webp`,
      mime: 'image/webp',
      bytes,
      width: 1280,
      height: 720,
    };
    variations.push(createVariation(variations, { title, thumbnail }));
  }
  const project = createProject({
    name: 'Sample project',
    doc: {
      ...starterDoc(),
      variations,
      channel: { ...channelOf('second-shelf'), subscribers: 48_600 },
      stats: { durationSeconds: 18 * 60 + 27, views: 9_300, age: { value: 5, unit: 'hour' } },
    },
    view,
  });
  return { ...project, id: SAMPLE_PROJECT_ID };
}

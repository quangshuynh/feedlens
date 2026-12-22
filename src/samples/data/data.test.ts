import { describe, expect, it } from 'vitest';
import { automotive } from './automotive';
import { channels } from './channels';
import { documentary } from './documentary';
import { education } from './education';
import { entertainment } from './entertainment';
import { essays } from './essays';
import { finance } from './finance';
import { gaming } from './gaming';
import { general } from './general';
import { lifestyle } from './lifestyle';
import { technology } from './technology';
import { uploads } from './uploads';

const collections = [
  automotive,
  technology,
  gaming,
  education,
  finance,
  documentary,
  lifestyle,
  essays,
  entertainment,
  uploads,
];
const videos = collections.flatMap((collection) => collection.videos);

const artwork = Object.keys(import.meta.glob('../art/**/*.webp')).map((path) =>
  path.replace('../art/', '').replace('.webp', ''),
);
const avatars = artwork.filter((key) => key.startsWith('avatars/'));
/** The sample project's own thumbnails and the still are not listed as videos. */
const thumbnails = artwork.filter((key) => !/^(avatars|project|stills)\//.test(key));

describe('bundled samples', () => {
  it('pairs every video with one piece of artwork, and the other way round', () => {
    expect(videos.map((video) => video.key).sort()).toEqual(thumbnails.sort());
  });

  it('pairs every channel with one avatar, and the other way round', () => {
    expect(Object.keys(channels).sort()).toEqual(
      avatars.map((key) => key.replace('avatars/', '')).sort(),
    );
  });

  it('credits every channel with at least one video', () => {
    expect([...new Set(videos.map((video) => video.channel))].sort()).toEqual(
      Object.keys(channels).sort(),
    );
  });

  it.each(collections)('files all eight $name videos under their own folder', ({ id, videos }) => {
    expect(videos).toHaveLength(8);
    expect(videos.every((video) => video.key.startsWith(`${id}/`))).toBe(true);
  });

  it('finds all twelve picks for the general mix', () => {
    expect(new Set(general.videos.map((video) => video.key)).size).toBe(12);
  });

  it('keeps titles within the 100 characters YouTube allows', () => {
    expect(videos.filter((video) => video.title.length > 100)).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import {
  addVideos,
  composeFeed,
  moveSlot,
  removeVideo,
  shufflePosition,
  shuffleVideos,
  updateVideo,
  VISIBLE_SLOTS,
} from './feed';
import { createListedVideo } from './project';
import { seededRandom } from './random';
import type { VideoList } from './types';

function listOf(count: number, position = 0): VideoList {
  return {
    position,
    videos: Array.from({ length: count }, (_, index) => ({
      ...createListedVideo({ title: `Video ${index}` }),
      id: `v${index}`,
    })),
  };
}

const order = (list: VideoList) =>
  composeFeed(list).map((slot) => (slot.kind === 'own' ? 'own' : slot.video.id));

describe('composeFeed', () => {
  it('inserts the own video at its position', () => {
    expect(order(listOf(3, 1))).toEqual(['v0', 'own', 'v1', 'v2']);
  });

  it('keeps the own video in the feed when the position is out of range', () => {
    expect(order(listOf(2, 99))).toEqual(['v0', 'v1', 'own']);
    expect(order(listOf(2, -4))).toEqual(['own', 'v0', 'v1']);
    expect(order(listOf(0, 3))).toEqual(['own']);
  });
});

describe('moveSlot', () => {
  it('moves the own video', () => {
    expect(order(moveSlot(listOf(3, 0), 0, 2))).toEqual(['v0', 'v1', 'own', 'v2']);
  });

  it('moves a surrounding video past the own video', () => {
    expect(order(moveSlot(listOf(3, 1), 3, 0))).toEqual(['v2', 'v0', 'own', 'v1']);
  });

  it('ignores a slot that does not exist', () => {
    const list = listOf(2, 0);
    expect(moveSlot(list, 9, 0)).toBe(list);
  });
});

describe('shuffling', () => {
  it('reorders surrounding videos without moving, losing or repeating any', () => {
    const list = listOf(8, 3);
    const result = shuffleVideos(list, seededRandom(7));
    expect(result.position).toBe(3);
    expect(result.videos).not.toEqual(list.videos);
    expect(result.videos.map((video) => video.id).sort()).toEqual(
      list.videos.map((video) => video.id).sort(),
    );
  });

  it('always changes the position, and keeps it near the top', () => {
    const random = seededRandom(11);
    let list = listOf(30, 0);
    for (let round = 0; round < 200; round += 1) {
      const next = shufflePosition(list, random);
      expect(next.position).not.toBe(list.position);
      expect(next.position).toBeGreaterThanOrEqual(0);
      expect(next.position).toBeLessThan(VISIBLE_SLOTS);
      list = next;
    }
  });

  it('copes with an empty feed', () => {
    expect(shufflePosition(listOf(0)).position).toBe(0);
    expect(shuffleVideos(listOf(0)).videos).toEqual([]);
  });
});

describe('editing', () => {
  it('keeps the own video between the same neighbours when an earlier one is removed', () => {
    expect(order(removeVideo(listOf(4, 2), 'v0'))).toEqual(['v1', 'own', 'v2', 'v3']);
    expect(order(removeVideo(listOf(4, 2), 'v3'))).toEqual(['v0', 'v1', 'own', 'v2']);
  });

  it('adds and updates without touching other videos', () => {
    const extra = { ...createListedVideo(), id: 'extra' };
    const list = addVideos(listOf(2), [extra]);
    const updated = updateVideo(list, 'extra', { title: 'New title', id: 'ignored' });
    expect(updated.videos.map((video) => video.id)).toEqual(['v0', 'v1', 'extra']);
    expect(updated.videos[2]?.title).toBe('New title');
    expect(updated.videos[0]).toBe(list.videos[0]);
  });
});

import { differentIndex, reshuffled, type RandomSource } from './random';
import type { ListedVideo, VideoList } from './types';

/** Identifies the creator's own video wherever videos are listed by id. */
export const OWN_VIDEO = 'own';

export type FeedSlot = { kind: 'own' } | { kind: 'listed'; video: ListedVideo };

/** The number of leading slots a viewer is likely to see, used when picking a random position. */
export const VISIBLE_SLOTS = 9;

export function clampPosition(position: number, videoCount: number): number {
  return Math.min(Math.max(0, Math.round(position) || 0), videoCount);
}

/** The surrounding videos with the creator's own video inserted at its position. */
export function composeFeed({ videos, position }: VideoList): FeedSlot[] {
  const slots: FeedSlot[] = videos.map((video) => ({ kind: 'listed', video }));
  slots.splice(clampPosition(position, videos.length), 0, { kind: 'own' });
  return slots;
}

function fromSlots(slots: readonly FeedSlot[]): VideoList {
  return {
    videos: slots.flatMap((slot) => (slot.kind === 'listed' ? [slot.video] : [])),
    position: Math.max(
      0,
      slots.findIndex((slot) => slot.kind === 'own'),
    ),
  };
}

/** Moves any slot, including the creator's own, to another place in the feed. */
export function moveSlot(list: VideoList, from: number, to: number): VideoList {
  const slots = composeFeed(list);
  const [moved] = slots.splice(from, 1);
  if (!moved) return list;
  slots.splice(Math.min(Math.max(0, to), slots.length), 0, moved);
  return fromSlots(slots);
}

/** Reorders the surrounding videos and leaves the creator's video in its slot. */
export function shuffleVideos(list: VideoList, random?: RandomSource): VideoList {
  return { ...list, videos: reshuffled(list.videos, random) };
}

/** Moves the creator's video to a different slot near the top of the feed. */
export function shufflePosition(list: VideoList, random?: RandomSource): VideoList {
  const slots = Math.min(list.videos.length + 1, VISIBLE_SLOTS);
  return { ...list, position: differentIndex(slots, list.position, random) };
}

export function addVideos(list: VideoList, added: readonly ListedVideo[]): VideoList {
  return { ...list, videos: [...list.videos, ...added] };
}

export function updateVideo(list: VideoList, id: string, patch: Partial<ListedVideo>): VideoList {
  return {
    ...list,
    videos: list.videos.map((video) => (video.id === id ? { ...video, ...patch, id } : video)),
  };
}

export function removeVideo(list: VideoList, id: string): VideoList {
  const index = list.videos.findIndex((video) => video.id === id);
  if (index < 0) return list;
  const videos = list.videos.filter((video) => video.id !== id);
  // Keep the creator's video between the same neighbors.
  const position = index < list.position ? list.position - 1 : list.position;
  return { videos, position: clampPosition(position, videos.length) };
}

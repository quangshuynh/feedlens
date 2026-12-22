import { OWN_VIDEO } from '@/core/feed';
import { composeFeed } from '@/core/feed';
import { activeVariation } from '@/core/project';
import type { ImageRef, ListKey, Project, Surface } from '@/core/types';
import type { FeedItem, SimulatedChannel, SubscribedChannel } from '@/youtube/types';
import { distinctChannels } from '@/youtube/shared/helpers';

type UrlOf = (ref: ImageRef | null) => string | null | undefined;

/** The channel page lists the creator's own uploads. Every other page shows competitors. */
export const listKeyFor = (surface: Surface): ListKey =>
  surface === 'channel' ? 'uploads' : 'competitors';

/** A title and thumbnail to try in the creator's slot. */
export interface Entry {
  title: string;
  thumbnail: { ref: ImageRef } | null;
}

export const PLACEHOLDER_TITLE = 'Your title goes here';
const PLACEHOLDER_CHANNEL = 'Your channel';

export function ownItem(project: Project, entry: Entry, urlOf: UrlOf): FeedItem {
  const { channel, stats } = project.doc;
  return {
    ...stats,
    id: OWN_VIDEO,
    own: true,
    title: entry.title.trim() || PLACEHOLDER_TITLE,
    channelName: channel.name.trim() || PLACEHOLDER_CHANNEL,
    verified: channel.verified,
    avatarUrl: urlOf(channel.avatar) ?? null,
    thumbnailUrl: urlOf(entry.thumbnail?.ref ?? null) ?? null,
  };
}

/** The whole feed in display order, with the given entry in the creator's slot. */
export function feedItems(
  project: Project,
  urlOf: UrlOf,
  entry: Entry = activeVariation(project),
  surface: Surface = project.view.surface,
): FeedItem[] {
  const listKey = listKeyFor(surface);
  const own = ownItem(project, entry, urlOf);
  return composeFeed(project.doc[listKey]).map((slot) => {
    if (slot.kind === 'own') return own;
    const { id, title, channel, thumbnail, durationSeconds, views, age } = slot.video;
    const shared = {
      id,
      own: false,
      title,
      durationSeconds,
      views,
      age,
      thumbnailUrl: urlOf(thumbnail) ?? null,
    };
    // Earlier uploads belong to the creator, whatever channel they were imported from.
    if (listKey === 'uploads') {
      const { channelName, verified, avatarUrl } = own;
      return { ...shared, channelName, verified, avatarUrl };
    }
    return {
      ...shared,
      channelName: channel.name,
      verified: channel.verified,
      avatarUrl: urlOf(channel.avatar) ?? null,
    };
  });
}

export function simulatedChannel(project: Project, urlOf: UrlOf): SimulatedChannel {
  const { name, verified, avatar, subscribers } = project.doc.channel;
  return {
    name: name.trim() || PLACEHOLDER_CHANNEL,
    verified,
    avatarUrl: urlOf(avatar) ?? null,
    subscribers,
  };
}

/** The viewer follows the competing channels, also while the channel page is open. */
export function subscribedChannels(project: Project, urlOf: UrlOf): SubscribedChannel[] {
  return distinctChannels(feedItems(project, urlOf, undefined, 'home'));
}

/** What someone might have typed to find this video. */
export function searchQueryFor(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'$-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .join(' ');
}

import type { ReactNode } from 'react';
import type { FeedItem, SubscribedChannel } from '../types';
import s from './shared.module.css';

export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

/** Fills the rest of the first screen with loading placeholders when a feed is short. */
export function placeholders(count: number, render: (index: number) => ReactNode): ReactNode[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => render(index));
}

/** Channels in the feed double as the viewer's subscriptions. */
export function distinctChannels(items: readonly FeedItem[]): SubscribedChannel[] {
  const channels = new Map<string, SubscribedChannel>();
  for (const { own, channelName, avatarUrl } of items) {
    if (!own && !channels.has(channelName)) {
      channels.set(channelName, { name: channelName, avatarUrl });
    }
  }
  return [...channels.values()];
}

/** YouTube's own limit. */
const HANDLE_LENGTH = 30;

/** Turns a channel name into the kind of handle shown under it. */
export function handleOf(name: string): string {
  const letters = [...name.normalize('NFKD').replace(/[^\p{L}\p{N}_.-]/gu, '')];
  return `@${letters.slice(0, HANDLE_LENGTH).join('') || 'channel'}`;
}

export const conceal = s.concealed;

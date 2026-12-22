import { describe, expect, it } from 'vitest';
import { OWN_VIDEO } from '@/core/feed';
import { createListedVideo, createProject } from '@/core/project';
import type { ImageRef, Project, Surface } from '@/core/types';
import { feedItems, listKeyFor, searchQueryFor, subscribedChannels } from './feed';

const urlOf = (ref: ImageRef | null) => (ref ? `url:${ref}` : null);

const rival = (title: string, name = 'Rival') =>
  createListedVideo({ title, channel: { name, verified: true, avatar: 'sample:face' } });

function project(surface: Surface = 'home'): Project {
  const { doc, ...rest } = createProject({
    name: 'Test',
    doc: {
      competitors: {
        videos: [rival('One'), rival('Two'), rival('Three', 'Someone else')],
        position: 1,
      },
      uploads: { videos: [rival('Earlier')], position: 0 },
    },
  });
  return {
    ...rest,
    doc: { ...doc, channel: { ...doc.channel, name: 'Mine', avatar: 'asset:me' } },
    view: { ...rest.view, surface },
  };
}

describe('feedItems', () => {
  it('puts the given title and thumbnail in the slot of the creator', () => {
    const items = feedItems(project(), urlOf, { title: 'Try this', thumbnail: { ref: 'asset:a' } });
    expect(items.map(({ title }) => title)).toEqual(['One', 'Try this', 'Two', 'Three']);
    expect(items[1]).toMatchObject({
      id: OWN_VIDEO,
      own: true,
      channelName: 'Mine',
      thumbnailUrl: 'url:asset:a',
    });
  });

  it('shows placeholders instead of empty text', () => {
    const base = project();
    const unnamed = {
      ...base,
      doc: { ...base.doc, channel: { ...base.doc.channel, name: '  ' } },
    };
    const own = feedItems(unnamed, urlOf, { title: ' ', thumbnail: null })[1];
    expect(own).toMatchObject({
      title: 'Your title goes here',
      channelName: 'Your channel',
      thumbnailUrl: null,
    });
  });

  it('lists earlier uploads on the channel page, under the name of the creator', () => {
    const items = feedItems(project('channel'), urlOf, { title: 'New', thumbnail: null });
    expect(items.map(({ title }) => title)).toEqual(['New', 'Earlier']);
    expect(items[1]).toMatchObject({
      channelName: 'Mine',
      verified: false,
      avatarUrl: 'url:asset:me',
    });
  });

  it('uses the same list on every other page', () => {
    const surfaces: Surface[] = ['home', 'search', 'suggested', 'subscriptions'];
    expect(new Set(surfaces.map(listKeyFor))).toEqual(new Set(['competitors']));
    expect(listKeyFor('channel')).toBe('uploads');
  });
});

describe('subscribedChannels', () => {
  it('lists every competing channel once, also while the channel page is open', () => {
    const names = subscribedChannels(project('channel'), urlOf).map(({ name }) => name);
    expect(names).toEqual(['Rival', 'Someone else']);
  });
});

describe('searchQueryFor', () => {
  it('turns a title into something a person might type', () => {
    expect(searchQueryFor('I Restored a $12 Camera Lens (and it BEAT my new one!)')).toBe(
      'i restored a $12 camera',
    );
    expect(searchQueryFor('Here’s What Didn’t Work')).toBe("here's what didn't work");
    expect(searchQueryFor('東京の夜 🌃 walk')).toBe('東京の夜 walk');
    expect(searchQueryFor('🔥🔥🔥')).toBe('');
  });
});

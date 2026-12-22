import { describe, expect, it } from 'vitest';
import { checkThumbnail, checkTitle } from '@/core/checks';
import { refsInDoc } from '@/core/project';
import { SAMPLE_COLLECTIONS, SAMPLE_VARIATIONS, sampleProject, starterDoc } from '.';
import { sampleUrl } from './art';

const files = import.meta.glob<string>('./art/project/*.webp', {
  eager: true,
  query: '?inline',
  import: 'default',
});

describe('sample project', () => {
  it('compares three finished versions of one video', () => {
    const { doc } = sampleProject({});
    expect(doc.variations.map(({ name }) => name)).toEqual(['A', 'B', 'C']);
    for (const { title, thumbnail } of doc.variations) {
      const checks = [...checkTitle(title), ...checkThumbnail(thumbnail!)];
      expect(checks.filter(({ level }) => level === 'problem')).toEqual([]);
    }
  });

  it('refers only to artwork that exists', () => {
    expect([...refsInDoc(sampleProject({}).doc)].filter((ref) => !sampleUrl(ref))).toEqual([]);
  });

  it('states the real file sizes', () => {
    const sizes = SAMPLE_VARIATIONS.map(({ file }) => {
      const [, data = ''] = files[`./art/project/${file}.webp`]?.split(',') ?? [];
      return atob(data).length;
    });
    expect(sizes).toEqual(SAMPLE_VARIATIONS.map(({ bytes }) => bytes));
  });
});

it('covers ten topics, with the general mix first', () => {
  expect(SAMPLE_COLLECTIONS.map(({ name }) => name)).toEqual([
    'General',
    'Automotive',
    'Technology',
    'Gaming',
    'Education',
    'Finance',
    'Documentary',
    'Lifestyle',
    'Video essays',
    'Entertainment',
  ]);
});

it('gives every new project videos of its own', () => {
  const [first, second] = [starterDoc(), starterDoc()].map(({ competitors }) => competitors.videos);
  expect(first).toHaveLength(12);
  expect(first?.some((video, index) => video.id === second?.[index]?.id)).toBe(false);
});

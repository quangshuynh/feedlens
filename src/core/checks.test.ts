import { describe, expect, it } from 'vitest';
import { checkThumbnail, checkTitle } from './checks';
import type { Thumbnail } from './types';

function thumbnail(fields: Partial<Thumbnail> = {}): Thumbnail {
  return {
    ref: 'asset:one',
    fileName: 'one.png',
    mime: 'image/png',
    bytes: 900_000,
    width: 1920,
    height: 1080,
    ...fields,
  };
}

const ids = (checks: { id: string }[]) => checks.map((check) => check.id);

describe('checkThumbnail', () => {
  it('accepts a normal 16:9 PNG', () => {
    expect(checkThumbnail(thumbnail())).toEqual([]);
    expect(checkThumbnail(thumbnail({ width: 1366, height: 768 }))).toEqual([]);
  });

  it('separates a rule from advice about size', () => {
    expect(checkThumbnail(thumbnail({ width: 480, height: 270 }))).toMatchObject([
      { id: 'thumbnail-too-narrow', level: 'problem' },
    ]);
    expect(checkThumbnail(thumbnail({ width: 960, height: 540 }))).toMatchObject([
      { id: 'thumbnail-soft', level: 'advice' },
    ]);
  });

  it('says where the bars will appear', () => {
    expect(checkThumbnail(thumbnail({ width: 1440, height: 1080 }))[0]?.message).toContain('sides');
    expect(checkThumbnail(thumbnail({ width: 2520, height: 1080 }))[0]?.message).toContain(
      'top and bottom',
    );
  });

  it('flags oversized files and formats YouTube does not list', () => {
    expect(ids(checkThumbnail(thumbnail({ bytes: 60 * 1024 ** 2, mime: 'image/avif' })))).toEqual([
      'thumbnail-bytes',
      'thumbnail-type',
    ]);
  });
});

describe('checkTitle', () => {
  it('accepts exactly 100 characters and flags 101', () => {
    expect(checkTitle('a'.repeat(100))).toEqual([]);
    expect(checkTitle('a'.repeat(101))[0]?.message).toContain('1 over');
  });

  it('warns that emoji may push a title over the limit', () => {
    expect(ids(checkTitle(`${'a'.repeat(98)}🎬🎬`))).toEqual(['title-emoji-length']);
  });

  it('flags brackets, stray spaces and an empty title', () => {
    expect(ids(checkTitle('A <b> title'))).toEqual(['title-brackets']);
    expect(ids(checkTitle(' Two  spaces'))).toEqual(['title-spaces']);
    expect(ids(checkTitle('   '))).toEqual(['title-empty']);
  });
});

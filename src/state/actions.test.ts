import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createListedVideo, createProject } from '@/core/project';
import { ImageError, ingestImage } from '@/media/ingest';
import { fetchPublicVideo, ImportError } from '@/media/youtubeImport';
import { setRepository } from '@/storage';
import { MemoryRepository } from '@/storage/memoryRepository';
import { imageFile, stubObjectUrls, testAsset, testThumbnail } from '@/test/images';
import {
  addBlankVideo,
  addCollection,
  addThumbnails,
  addVariation,
  addVideosFromImages,
  copyVariation,
  deleteVariation,
  importVideos,
  keepAsVariation,
  loadCollection,
  moveInFeed,
  removeListed,
  setTitle,
  shuffleOwnSlot,
  stepVariation,
  updateListed,
} from './actions';
import { useNotices } from './notices';
import { OWN_VIDEO, selectVideo, setView, showProject, undoEdit, useStudio } from './studio';

// Decoding and downloading are covered by their own tests. Here only the editing matters.
vi.mock(import('@/media/ingest'), async (original) => ({
  ...(await original()),
  ingestImage: vi.fn(),
}));
vi.mock(import('@/media/youtubeImport'), async (original) => ({
  ...(await original()),
  fetchPublicVideo: vi.fn(),
}));

const current = () => {
  const { project } = useStudio.getState();
  if (!project) throw new Error('No project is open.');
  return project;
};
const variations = () => current().doc.variations;
const active = () => variations().find(({ id }) => id === current().view.activeVariationId);
const rivals = () => current().doc.competitors;
const rivalTitles = () => rivals().videos.map(({ title }) => title);
const messages = () => useNotices.getState().notices.map(({ message }) => message);

beforeEach(() => {
  stubObjectUrls();
  setRepository(new MemoryRepository());
  useNotices.setState({ notices: [], announcement: '' });
  vi.mocked(ingestImage).mockImplementation((file) => {
    if (file.name.endsWith('.gif')) {
      return Promise.reject(new ImageError('GIF files are not supported.'));
    }
    const id = file.name.replace(/\..*/, '');
    const { width, height, mime, bytes } = testThumbnail(id);
    return Promise.resolve({
      asset: testAsset(id),
      original: { fileName: file.name, mime, bytes, width, height },
    });
  });
  showProject(
    createProject({
      name: 'Test',
      doc: {
        competitors: {
          videos: ['One', 'Two', 'Three'].map((title) => createListedVideo({ title })),
          position: 1,
        },
      },
    }),
  );
});

describe('adding thumbnails', () => {
  it('fills the empty variation first, then adds new ones with the same title', async () => {
    setTitle(variations()[0]!.id, 'My title');
    await addThumbnails([imageFile('a.png')]);
    expect(variations()).toHaveLength(1);
    expect(variations()[0]?.thumbnail?.ref).toBe('asset:a');

    await addThumbnails([imageFile('b.png')]);
    expect(variations().map(({ name, title }) => `${name} ${title}`)).toEqual([
      'A My title',
      'B My title',
    ]);
    expect(active()?.name).toBe('B');
    expect(messages()).toEqual(['Added as variation B.']);
  });

  it('adds several images as one step', async () => {
    await addThumbnails(['a.png', 'b.png', 'c.png'].map(imageFile));
    expect(variations().map(({ thumbnail }) => thumbnail?.ref)).toEqual([
      'asset:a',
      'asset:b',
      'asset:c',
    ]);
    undoEdit();
    expect(variations()).toHaveLength(1);
    expect(variations()[0]?.thumbnail).toBeNull();
  });

  it('reports files that cannot be read and still adds the others', async () => {
    await addThumbnails(['bad.gif', 'good.png', 'worse.gif'].map(imageFile));
    expect(variations()[0]?.thumbnail?.ref).toBe('asset:good');
    expect(messages()).toEqual(['GIF files are not supported.']);
  });
});

describe('undo notices', () => {
  it('undo exactly what they describe, and leave with the next edit', () => {
    copyVariation(variations()[0]!.id);
    deleteVariation(variations()[1]!);
    const [notice] = useNotices.getState().notices;
    expect(notice?.message).toBe('Deleted variation B.');
    notice?.action?.run();
    expect(variations()).toHaveLength(2);

    deleteVariation(variations()[1]!);
    expect(messages()).toContain('Deleted variation B.');
    setTitle(variations()[0]!.id, 'Something newer');
    expect(messages()).toEqual([]);
  });
});

describe('variations', () => {
  it('start from the title that is open', () => {
    setTitle(variations()[0]!.id, 'Same words');
    addVariation();
    expect(active()).toMatchObject({ name: 'B', title: 'Same words', thumbnail: null });
  });

  it('step around in both directions', () => {
    addVariation();
    addVariation();
    expect(active()?.name).toBe('C');
    stepVariation(1);
    expect(active()?.name).toBe('A');
    stepVariation(-1);
    expect(active()?.name).toBe('C');
  });

  it('keep a combination only once', () => {
    const mix = { title: 'Mixed', thumbnail: testThumbnail('a') };
    keepAsVariation(mix);
    keepAsVariation(mix);
    expect(variations()).toHaveLength(2);
    expect(messages().at(-1)).toBe('That is already variation B.');
  });
});

describe('surrounding videos', () => {
  it('move past the video of the creator', () => {
    moveInFeed(0, 2);
    expect(rivalTitles()).toEqual(['Two', 'One', 'Three']);
    expect(rivals().position).toBe(0);
  });

  it('give the video of the creator a different place', () => {
    const before = rivals().position;
    shuffleOwnSlot();
    expect(rivals().position).not.toBe(before);
    expect(rivalTitles()).toEqual(['One', 'Two', 'Three']);
  });

  it('belong to the channel page while that is open', () => {
    setView({ surface: 'channel' });
    const uploads = current().doc.uploads.videos.length;
    addBlankVideo();
    expect(current().doc.uploads.videos).toHaveLength(uploads + 1);
    expect(rivals().videos).toHaveLength(3);
  });

  it('are named after their files and opened for editing', async () => {
    await addVideosFromImages([imageFile('Big reveal.png'), imageFile('Other.png')]);
    expect(rivalTitles().slice(-2)).toEqual(['Big reveal', 'Other']);
    expect(useStudio.getState().selectedId).toBe(rivals().videos.at(-2)?.id);
  });

  it('close their details when they are removed', () => {
    const [first] = rivals().videos;
    selectVideo(first!.id);
    updateListed(first!.id, { views: 5 });
    expect(rivals().videos[0]?.views).toBe(5);
    removeListed(first!.id);
    expect(rivalTitles()).toEqual(['Two', 'Three']);
    expect(useStudio.getState().selectedId).toBe(OWN_VIDEO);
  });

  it('can be swapped for a collection, or joined by one twice', () => {
    const collection = [createListedVideo({ title: 'New' })];
    loadCollection('Rivals', collection);
    expect(rivalTitles()).toEqual(['New']);
    expect(rivals().position).toBe(1);
    addCollection('Rivals', collection);
    addCollection('Rivals', collection);
    expect(new Set(rivals().videos.map(({ id }) => id)).size).toBe(3);
  });
});

describe('importing public videos', () => {
  const signal = () => new AbortController().signal;

  it('adds what works as one step and returns what does not', async () => {
    vi.mocked(fetchPublicVideo).mockImplementation((link) =>
      link === 'private'
        ? Promise.reject(new ImportError('This video is private.'))
        : Promise.resolve({
            title: `Video ${link}`,
            channelName: 'Real channel',
            sourceUrl: `https://www.youtube.com/watch?v=${link}`,
            image: link === 'no-image' ? null : imageFile('import.png'),
          }),
    );
    const failed = await importVideos(['first', 'private', 'no-image'], signal());
    expect(failed).toEqual([{ link: 'private', message: 'This video is private.' }]);
    expect(rivalTitles().slice(-2)).toEqual(['Video first', 'Video no-image']);
    expect(rivals().videos.at(-2)).toMatchObject({
      thumbnail: 'asset:import',
      channel: { name: 'Real channel' },
    });
    expect(rivals().videos.at(-1)?.thumbnail).toBeNull();
    undoEdit();
    expect(rivalTitles()).toEqual(['One', 'Two', 'Three']);
  });

  it('adds nothing after it was cancelled', async () => {
    const controller = new AbortController();
    vi.mocked(fetchPublicVideo).mockImplementation(() => {
      controller.abort();
      return Promise.reject(new DOMException('Aborted', 'AbortError'));
    });
    expect(await importVideos(['first'], controller.signal)).toEqual([]);
    expect(rivals().videos).toHaveLength(3);
  });
});

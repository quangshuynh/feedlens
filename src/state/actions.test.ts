import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OWN_VIDEO } from '@/core/feed';
import { createListedVideo, createProject } from '@/core/project';
import type { ProjectDoc } from '@/core/types';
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
  replaceListedPicture,
  replaceListedThumbnail,
  replaceThumbnail,
  setChannelPicture,
  setTitle,
  shuffleOwnSlot,
  stepVariation,
  updateListed,
} from './actions';
import { flushSave, startAutosave } from './autosave';
import { clearEverything } from './library';
import { useNotices } from './notices';
import { openProject, selectVideo, setView, showProject, undoEdit, useStudio } from './studio';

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

describe('an image that takes a while to prepare', () => {
  afterEach(() => vi.useRealTimers());

  const late = () => imageFile('late.png');

  /** Holds every image back until the returned function is called. */
  function holdImages(): () => void {
    const prepare = vi.mocked(ingestImage).getMockImplementation();
    let release = () => undefined as void;
    const released = new Promise<void>((resolve) => (release = resolve));
    vi.mocked(ingestImage).mockImplementation(async (...image) => {
      await released;
      return prepare!(...image);
    });
    return release;
  }

  it.each<[string, () => Promise<void>, (doc: ProjectDoc) => unknown]>([
    [
      'new thumbnail',
      () => addThumbnails([late()]),
      ({ variations: [first] }) => first?.thumbnail?.ref,
    ],
    [
      'replaced thumbnail',
      () => replaceThumbnail(variations()[0]!.id, late()),
      ({ variations: [first] }) => first?.thumbnail?.ref,
    ],
    ['channel picture', () => setChannelPicture(late()), ({ channel }) => channel.avatar],
    [
      'surrounding video',
      () => addVideosFromImages([late()]),
      ({ competitors }) => competitors.videos.at(-1)?.thumbnail,
    ],
  ])('stays with its project when another one is opened: %s', async (_, give, find) => {
    const repository = new MemoryRepository();
    setRepository(repository);
    const stopSaving = startAutosave();
    const first = current();
    const second = createProject({ name: 'Second' });
    await repository.saveProject(second);
    const release = holdImages();

    const given = give();
    const opened = openProject(second.id);
    release();
    await Promise.all([given, opened]);
    await flushSave();
    stopSaving();

    expect(current()).toEqual(second);
    const left = await repository.getProject(first.id);
    expect(left && find(left.doc)).toBe('asset:late');
  });

  it.each<[string, () => Promise<void>, () => unknown]>([
    ['new video', () => addVideosFromImages([late()]), () => rivals().videos.at(-1)?.thumbnail],
    [
      'thumbnail',
      () => replaceListedThumbnail(rivals().videos[0]!.id, late()),
      () => rivals().videos[0]?.thumbnail,
    ],
    [
      'channel picture',
      () => replaceListedPicture(rivals().videos[0]!.id, late()),
      () => rivals().videos[0]?.channel.avatar,
    ],
  ])('stays with its list when another page is shown: %s', async (_, give, find) => {
    const release = holdImages();
    const given = give();
    setView({ surface: 'channel' });
    release();
    await given;
    expect(find()).toBe('asset:late');
  });

  it('stays with its variation when another one is shown', async () => {
    setTitle(variations()[0]!.id, 'First title');
    await addThumbnails([imageFile('a.png')]);
    addVariation();
    const empty = active()!;
    const release = holdImages();
    const given = addThumbnails([late()]);
    setView({ activeVariationId: variations()[0]!.id });
    release();
    await given;
    expect(variations().map(({ thumbnail }) => thumbnail?.ref)).toEqual(['asset:a', 'asset:late']);
    expect(variations()[1]?.id).toBe(empty.id);
  });

  it('leaves alone what was typed meanwhile', async () => {
    const [video] = rivals().videos;
    const release = holdImages();
    const given = replaceListedPicture(video!.id, late());
    updateListed(video!.id, { channel: { ...video!.channel, name: 'New name' } });
    release();
    await given;
    expect(rivals().videos[0]?.channel).toMatchObject({ name: 'New name', avatar: 'asset:late' });
  });

  it('is announced after a moment, until it is there', async () => {
    vi.useFakeTimers();
    const release = holdImages();
    const given = addThumbnails([late(), imageFile('later.png')]);
    await vi.advanceTimersByTimeAsync(300);
    expect(messages()).toEqual([]);
    await vi.advanceTimersByTimeAsync(300);
    expect(messages()).toEqual(['Preparing 2 images']);
    release();
    await given;
    expect(messages()).toEqual(['Added as variation B.']);
  });

  it('is not stored after everything was deleted', async () => {
    const repository = new MemoryRepository();
    setRepository(repository);
    const release = holdImages();
    const given = addThumbnails([late()]);
    const cleared = clearEverything();
    release();
    await Promise.all([given, cleared]);
    expect(await repository.getAsset('late')).toBeNull();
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
    expect(messages()).toEqual(['Added 1 video from “Rivals”.']);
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

  it('adds nothing after it was canceled', async () => {
    const controller = new AbortController();
    vi.mocked(fetchPublicVideo).mockImplementation(() => {
      controller.abort();
      return Promise.reject(new DOMException('Aborted', 'AbortError'));
    });
    expect(await importVideos(['first'], controller.signal)).toEqual([]);
    expect(rivals().videos).toHaveLength(3);
  });
});

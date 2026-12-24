import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testAsset } from '@/test/images';
import {
  canShow,
  ImageError,
  imageFilesFrom,
  ingestImage,
  MAX_IMAGE_BYTES,
  sniffImageType,
} from './ingest';

const SIGNATURES = {
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  jpeg: [0xff, 0xd8, 0xff, 0xe0],
  webp: [...'RIFF....WEBPVP8 '].map((character) => character.charCodeAt(0)),
  avif: [0, 0, 0, 0x20, ...[...'ftypavif....'].map((character) => character.charCodeAt(0))],
  avifByCompatibleBrand: [
    0,
    0,
    0,
    0x20,
    ...[...'ftypmif1....mif1avif'].map((character) => character.charCodeAt(0)),
  ],
  heic: [0, 0, 0, 0x20, ...[...'ftypheic....'].map((character) => character.charCodeAt(0))],
  gif: [...'GIF89a'].map((character) => character.charCodeAt(0)),
};

const fileOf = (bytes: number[], name: string, type = '') =>
  new File([new Uint8Array(bytes)], name, { type });

describe('sniffImageType', () => {
  it.each([
    ['png', 'image/png'],
    ['jpeg', 'image/jpeg'],
    ['webp', 'image/webp'],
    ['avif', 'image/avif'],
    ['avifByCompatibleBrand', 'image/avif'],
    ['heic', 'image/heic'],
    ['gif', 'image/gif'],
  ] as const)('recognizes %s', (name, expected) => {
    expect(sniffImageType(new Uint8Array(SIGNATURES[name]))).toBe(expected);
  });

  it('does not trust anything else', () => {
    expect(sniffImageType(new TextEncoder().encode('<svg xmlns="'))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

let bitmap: { width: number; height: number; close: () => void };

beforeEach(() => {
  bitmap = { width: 1280, height: 720, close: vi.fn() };
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(() => Promise.resolve(bitmap)),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe('ingestImage', () => {
  it('keeps small images byte for byte and gives equal content the same id', async () => {
    const first = await ingestImage(fileOf(SIGNATURES.png, 'a.png'));
    const second = await ingestImage(fileOf(SIGNATURES.png, 'renamed.png'));
    expect([...new Uint8Array(first.asset.data)]).toEqual(SIGNATURES.png);
    expect(first.original).toMatchObject({ fileName: 'a.png', mime: 'image/png', width: 1280 });
    expect(second.asset.id).toBe(first.asset.id);
    expect(bitmap.close).toHaveBeenCalled();
  });

  it('uses the real type when the extension is wrong', async () => {
    const result = await ingestImage(fileOf(SIGNATURES.jpeg, 'really-a-jpeg.png', 'image/png'));
    expect(result.original.mime).toBe('image/jpeg');
  });

  it.each([
    ['an empty file', fileOf([], 'empty.png'), /is empty/],
    ['a GIF', fileOf(SIGNATURES.gif, 'a.gif'), /GIF files are not supported/],
    ['an iPhone photo', fileOf(SIGNATURES.heic, 'a.heic'), /HEIC files are not supported/],
    ['an SVG', fileOf([60, 115, 118, 103], 'a.svg'), /SVG files are not supported/],
    ['text renamed to PNG', fileOf([104, 105], 'notes.png'), /not an image FeedLens can read/],
  ])('refuses %s and says why', async (_, file, message) => {
    await expect(ingestImage(file)).rejects.toThrow(message);
  });

  it('refuses files and dimensions that could crash the tab', async () => {
    const huge = fileOf(SIGNATURES.png, 'huge.png');
    Object.defineProperty(huge, 'size', { value: MAX_IMAGE_BYTES + 1 });
    await expect(ingestImage(huge)).rejects.toThrow(/largest image/);

    Object.assign(bitmap, { width: 20_000, height: 20_000 });
    await expect(ingestImage(fileOf(SIGNATURES.png, 'wide.png'))).rejects.toThrow(/too large/);
    expect(bitmap.close).toHaveBeenCalled();
  });

  it('says so when a file was moved or deleted since it was chosen', async () => {
    const file = fileOf(SIGNATURES.png, 'moved.png');
    const gone = () => Promise.reject(new DOMException('Not found', 'NotFoundError'));
    vi.spyOn(file, 'slice').mockReturnValue(Object.assign(new Blob(), { arrayBuffer: gone }));
    const failed = ingestImage(file);
    await expect(failed).rejects.toBeInstanceOf(ImageError);
    await expect(failed).rejects.toThrow(/"moved.png" could not be read/);
  });

  it('explains a damaged image and an unsupported AVIF differently', async () => {
    vi.mocked(createImageBitmap).mockRejectedValue(new Error('decode'));
    await expect(ingestImage(fileOf(SIGNATURES.png, 'a.png'))).rejects.toThrow(/damaged/);
    await expect(ingestImage(fileOf(SIGNATURES.avif, 'a.avif'))).rejects.toThrow(/Convert it/);
  });
});

describe('canShow', () => {
  it('accepts an image that opens', async () => {
    expect(await canShow(testAsset('good'))).toBe(true);
    expect(bitmap.close).toHaveBeenCalled();
  });

  it('refuses one that is damaged, or that could crash the tab', async () => {
    Object.assign(bitmap, { width: 20_000, height: 20_000 });
    expect(await canShow(testAsset('bomb'))).toBe(false);
    expect(bitmap.close).toHaveBeenCalled();

    vi.mocked(createImageBitmap).mockRejectedValue(new Error('decode'));
    expect(await canShow(testAsset('damaged'))).toBe(false);
  });
});

it('collects images from a paste and names unnamed screenshots', () => {
  const files = [
    fileOf(SIGNATURES.png, 'image.png', 'image/png'),
    fileOf([1], 'notes.txt', 'text/plain'),
    fileOf(SIGNATURES.avif, 'cover.avif'),
  ];
  const found = imageFilesFrom({ files } as unknown as DataTransfer);
  expect(found.map((file) => file.name)).toEqual(['Pasted image.png', 'cover.avif']);
  expect(imageFilesFrom(null)).toEqual([]);
});

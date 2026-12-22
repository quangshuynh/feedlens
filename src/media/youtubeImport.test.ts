import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchPublicVideo } from './youtubeImport';

const ID = 'a1B2c3D4e5_';
const LINK = `https://youtu.be/${ID}`;
const details = { title: 'A real title', author_name: 'A channel' };

describe('fetchPublicVideo', () => {
  const request = vi.fn<typeof fetch>();

  beforeEach(() => {
    request.mockReset();
    vi.stubGlobal('fetch', request);
  });

  afterEach(() => vi.unstubAllGlobals());

  const requestedUrls = () => request.mock.calls.map(([url]) => url as string);

  it('reads public details and falls back to a smaller thumbnail', async () => {
    request
      .mockResolvedValueOnce(Response.json(details))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response('jpeg bytes'));

    const video = await fetchPublicVideo(LINK);
    expect(video).toMatchObject({
      title: 'A real title',
      channelName: 'A channel',
      sourceUrl: `https://www.youtube.com/watch?v=${ID}`,
    });
    expect(video.image?.name).toBe(`${ID}.jpg`);
    expect(requestedUrls()).toEqual([
      expect.stringMatching(/^https:\/\/www\.youtube\.com\/oembed\?/),
      `https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${ID}/hq720.jpg`,
    ]);
  });

  it('never sends cookies or a referrer', async () => {
    request.mockResolvedValueOnce(Response.json(details)).mockResolvedValue(new Response('x'));
    await fetchPublicVideo(LINK);
    for (const [, options] of request.mock.calls) {
      expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    }
  });

  it('still returns the details when no thumbnail loads', async () => {
    request
      .mockResolvedValueOnce(Response.json(details))
      .mockRejectedValue(new TypeError('offline'));
    expect((await fetchPublicVideo(LINK)).image).toBeNull();
  });

  it('does not contact YouTube for a link that is not a video', async () => {
    await expect(fetchPublicVideo('https://example.com')).rejects.toThrow(/not a YouTube video/);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    [403, /private or cannot be embedded/],
    [400, /no public video/],
    [404, /no public video/],
  ])('explains status %i', async (status, message) => {
    request.mockResolvedValue(new Response('', { status }));
    await expect(fetchPublicVideo(LINK)).rejects.toThrow(message);
  });

  it('explains a network failure and an unexpected reply', async () => {
    request.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(fetchPublicVideo(LINK)).rejects.toThrow(/could not be reached/);
    request.mockResolvedValueOnce(new Response('<html>'));
    await expect(fetchPublicVideo(LINK)).rejects.toThrow(/unexpected reply/);
  });
});

import { parseVideoId, watchUrl } from '@/core/youtubeUrl';

/**
 * Reads the public title, channel and thumbnail of a video through YouTube's own oEmbed
 * endpoint. It needs no key or account, and both hosts allow requests from other sites.
 * Views, length and age are not part of oEmbed, so the creator fills those in.
 */
const OEMBED_ENDPOINT = 'https://www.youtube.com/oembed';

/** Largest first. The 4:3 sizes are skipped because they have black bars baked in. */
const THUMBNAIL_SIZES = ['maxresdefault', 'hq720', 'mqdefault'];

export class ImportError extends Error {
  override name = 'ImportError';
}

export interface PublicVideo {
  title: string;
  channelName: string;
  sourceUrl: string;
  /** Null when the details loaded but the image did not. */
  image: File | null;
}

const requestOptions: RequestInit = { credentials: 'omit', referrerPolicy: 'no-referrer' };

async function fetchThumbnail(videoId: string, signal?: AbortSignal): Promise<File | null> {
  for (const size of THUMBNAIL_SIZES) {
    try {
      const url = `https://i.ytimg.com/vi/${videoId}/${size}.jpg`;
      const response = await fetch(url, { ...requestOptions, signal });
      if (!response.ok) continue;
      return new File([await response.blob()], `${videoId}.jpg`, { type: 'image/jpeg' });
    } catch (error) {
      if (signal?.aborted) throw error;
    }
  }
  return null;
}

export async function fetchPublicVideo(link: string, signal?: AbortSignal): Promise<PublicVideo> {
  const videoId = parseVideoId(link);
  if (!videoId) {
    throw new ImportError('That is not a YouTube video link. Paste the address of a single video.');
  }

  const sourceUrl = watchUrl(videoId);
  const query = new URLSearchParams({ url: sourceUrl, format: 'json' });
  let response: Response;
  try {
    response = await fetch(`${OEMBED_ENDPOINT}?${query}`, { ...requestOptions, signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ImportError(
      'YouTube could not be reached. Check your connection or any blockers, or add the video by hand.',
    );
  }
  if (response.status === 401 || response.status === 403) {
    throw new ImportError('That video is private or cannot be embedded. Add it by hand instead.');
  }
  if (!response.ok) {
    throw new ImportError('YouTube has no public video at that link. Check it, or add it by hand.');
  }

  const details = (await response.json().catch(() => null)) as {
    title?: unknown;
    author_name?: unknown;
  } | null;
  if (typeof details?.title !== 'string') {
    throw new ImportError('YouTube sent an unexpected reply. Add the video by hand instead.');
  }
  return {
    title: details.title,
    channelName: typeof details.author_name === 'string' ? details.author_name : 'Another channel',
    sourceUrl,
    image: await fetchThumbnail(videoId, signal),
  };
}

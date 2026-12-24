const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/** Reads the video ID from any common YouTube link. Returns null for anything else. */
export function parseVideoId(input: string): string | null {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }

  const segments = url.pathname.split('/').filter(Boolean);
  let candidate: string | null | undefined = null;
  if (url.hostname === 'youtu.be') {
    candidate = segments[0];
  } else if (YOUTUBE_HOSTS.has(url.hostname)) {
    const [kind, id] = segments;
    candidate = ['shorts', 'live', 'embed', 'v'].includes(kind ?? '')
      ? id
      : url.searchParams.get('v');
  }
  return candidate && VIDEO_ID.test(candidate) ? candidate : null;
}

export function watchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

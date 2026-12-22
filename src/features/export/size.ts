/** Mobile Safari refuses larger canvases. Other browsers allow far more than anyone can share. */
export function maxPixels({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): number {
  // An iPad calls itself a Macintosh, but no Macintosh has a touch screen.
  const mobileSafari =
    /iphone|ipad/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1);
  return mobileSafari ? 16_000_000 : 100_000_000;
}

export interface ImageSize {
  scale: number;
  width: number;
  height: number;
  /** Whether the image had to be smaller than asked for. */
  reduced: boolean;
}

/** The size an image gets: the one asked for, or the largest this browser can draw. */
export function imageSize(
  width: number,
  height: number,
  asked: number,
  limit = maxPixels(navigator),
): ImageSize {
  const largest = Math.floor(Math.sqrt(limit / (width * height)) * 10) / 10;
  const scale = Math.min(asked, Math.max(0.5, largest));
  return {
    scale,
    width: Math.floor(width * scale),
    height: Math.floor(height * scale),
    reduced: scale < asked,
  };
}

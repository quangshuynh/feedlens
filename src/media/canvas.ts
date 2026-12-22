export function newCanvas(
  width: number,
  height: number,
  settings?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', settings);
  if (!context) throw new Error('The browser gave no canvas to draw on.');
  context.imageSmoothingQuality = 'high';
  return context;
}

/**
 * Halves a picture until it is less than twice as wide as needed. Browsers that make a picture much
 * smaller in one step skip pixels, which leaves grain and jagged edges.
 */
export function halveTo(
  picture: ImageBitmap | HTMLImageElement,
  neededWidth: number,
): ImageBitmap | HTMLImageElement | HTMLCanvasElement {
  let current: ImageBitmap | HTMLImageElement | HTMLCanvasElement = picture;
  let [width, height] =
    'naturalWidth' in picture
      ? [picture.naturalWidth, picture.naturalHeight]
      : [picture.width, picture.height];
  while (width >= neededWidth * 2 && width > 1) {
    [width, height] = [Math.round(width / 2), Math.max(1, Math.round(height / 2))];
    const context = newCanvas(width, height);
    context.drawImage(current, 0, 0, width, height);
    current = context.canvas;
  }
  return current;
}

import { halveTo, newCanvas } from '@/media/canvas';

/** An area of the finished image, in pixels. */
export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** An area of the window, as the browser measures it. */
export type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

/** Red, green, blue and opacity of one pixel after the other. */
export type Pixels = ArrayLike<number>;

/** The part of a picture its box shows. It reaches past the picture where bars fill the box. */
function shownPart(picture: HTMLImageElement, box: Area): Area {
  const { naturalWidth, naturalHeight } = picture;
  const fits = getComputedStyle(picture).objectFit === 'contain' ? Math.min : Math.max;
  const scale = fits(box.width / naturalWidth, box.height / naturalHeight);
  const [width, height] = [box.width / scale, box.height / scale];
  return { x: (naturalWidth - width) / 2, y: (naturalHeight - height) / 2, width, height };
}

/** The middle half of an area, where nothing lies on top of a picture. */
export const middleOf = ({ x, y, width, height }: Area): Area => ({
  x: x + width / 4,
  y: y + height / 4,
  width: width / 2,
  height: height / 2,
});

/**
 * Exchanges the pictures in a copy of `node` that are much larger than they get drawn. Firefox and
 * Safari skip pixels when they reduce a picture inside an SVG.
 */
export function reducePictures(copy: Element, node: Element, place: (box: Box) => Area): void {
  const copies = [...copy.querySelectorAll('img')];
  const pictures = [...node.querySelectorAll('img')];
  if (copies.length !== pictures.length) return;
  const known = new Map<string, string | null>();
  pictures.forEach((picture, index) => {
    const area = place(picture.getBoundingClientRect());
    if (area.width === 0 || area.height === 0 || picture.naturalWidth === 0) return;
    const neededWidth = (picture.naturalWidth * area.width) / shownPart(picture, area).width;
    const key = `${Math.round(neededWidth)} ${picture.currentSrc}`;
    let data = known.get(key);
    if (data === undefined) {
      const smaller = halveTo(picture, neededWidth);
      data = smaller instanceof HTMLCanvasElement ? smaller.toDataURL('image/png') : null;
      known.set(key, data);
    }
    if (data) copies[index]?.setAttribute('src', data);
  });
}

/** A picture is judged by this many parts along each side, and each part by this many pixels. */
const PARTS = 6;
const PART_SIZE = 8;

/** Samples from the parts of a picture that an area shows in its middle. */
export function partsOf(picture: HTMLImageElement, area: Area): Pixels[] {
  const size = PARTS * PART_SIZE;
  const context = newCanvas(size, size, { willReadFrequently: true });
  const { x, y, width, height } = middleOf(shownPart(picture, area));
  context.drawImage(picture, x, y, width, height, 0, 0, size, size);
  return Array.from({ length: PARTS * PARTS }, (_, index) => {
    const [column, row] = [index % PARTS, Math.floor(index / PARTS)];
    return context.getImageData(column * PART_SIZE, row * PART_SIZE, PART_SIZE, PART_SIZE).data;
  });
}

/** One color all over, apart from what compression does to it. */
export function isFlat(pixels: Pixels): boolean {
  const lowest = [255, 255, 255];
  const highest = [0, 0, 0];
  for (let index = 0; index < pixels.length; index += 1) {
    const channel = index % 4;
    if (channel === 3) continue;
    const value = pixels[index] as number;
    const low = Math.min(lowest[channel] as number, value);
    const high = Math.max(highest[channel] as number, value);
    if (high - low > 4) return false;
    lowest[channel] = low;
    highest[channel] = high;
  }
  return true;
}

/**
 * Whether an area is still empty although a picture belongs there. An empty area shows a single
 * color. A picture can do that too, but then each of its parts has this color on average. Single
 * pixels say little, because fine details disappear when a picture gets smaller.
 *
 * Where a picture is not solid, there is no telling which color to expect.
 */
export function isMissing(drawn: Pixels, parts: Pixels[]): boolean {
  if (!isFlat(drawn)) return false;
  return parts.some((part) =>
    [0, 1, 2].some((channel) => {
      let difference = 0;
      for (let pixel = 0; pixel < part.length; pixel += 4) {
        const solid = (part[pixel + 3] as number) > 250;
        if (solid) difference += (part[pixel + channel] as number) - (drawn[channel] as number);
      }
      return Math.abs(difference) / (part.length / 4) > 16;
    }),
  );
}

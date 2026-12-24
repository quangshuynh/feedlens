import { createContext, destroyContext, domToForeignObjectSvg } from 'modern-screenshot';
import { applyLens, isLensActive, NO_LENS, type LensSettings } from '@/media/lens';
import { drawCopy } from './draw';
import { embeddedFontCss } from './fonts';
import type { Area, Box } from './pictures';
import { imageSize } from './size';

export type ImageFormat = 'image/png' | 'image/jpeg';

export interface RenderOptions {
  scale: number;
  format: ImageFormat;
  lens?: LensSettings;
}

/**
 * Styles are copied by comparing every element with the browser's defaults, read from a hidden
 * frame. Firefox needs a moment to load that frame and reports different margins until it has, so
 * captures start from one that is ready.
 */
function loadFrameForDefaults(): Promise<HTMLIFrameElement> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
    frame.srcdoc = '<!doctype html><title></title><body>';
    frame.addEventListener('load', () => resolve(frame), { once: true });
    document.body.append(frame);
  });
}

/** What to copy from every element. Only Chromium lists the limit on lines by itself. */
const stylesOf = (element: Element) => [
  ...new Set([...getComputedStyle(element), '-webkit-line-clamp']),
];

/**
 * Text gets an ellipsis at the end of its last line only with all three of these. Browsers report
 * another display than the one that was set, and Safari writes the limit in a form that it cannot
 * read itself. So the copy gets them as text.
 */
const cutOffAfter = (lines: number) =>
  `display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: ${lines};`;

const isOverlay = (node: Node) => node instanceof Element && node.hasAttribute('data-feed-overlay');

function toBlob(canvas: HTMLCanvasElement, format: ImageFormat): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be encoded.'))),
      format,
      0.92,
    );
  });
}

/** Finds where parts of `node` end up on an image of it, which may be shown smaller than it is. */
function placeOn(node: HTMLElement, scale: number): (box: Box) => Area {
  const outer = node.getBoundingClientRect();
  const ratio = (node.offsetWidth / outer.width) * scale;
  return ({ left, top, right, bottom }) => ({
    x: Math.round((left - outer.left) * ratio),
    y: Math.round((top - outer.top) * ratio),
    width: Math.round((right - left) * ratio),
    height: Math.round((bottom - top) * ratio),
  });
}

/** Draws a part of the page as an image, at its natural size times `scale`. */
export async function renderImage(node: HTMLElement, options: RenderOptions): Promise<Blob> {
  const { format, lens = NO_LENS } = options;
  const cssText = await embeddedFontCss();
  const { scale } = imageSize(node.offsetWidth, node.offsetHeight, options.scale);
  const filtered = isLensActive(lens);

  const capture = async (element: HTMLElement, filter?: (child: Node) => boolean) => {
    const context = await createContext(element, {
      width: element.offsetWidth,
      height: element.offsetHeight,
      scale,
      font: { cssText },
      filter,
      includeStyleProperties: stylesOf(element),
      timeout: 20_000,
      // The lens is applied to the finished pixels below. Not every browser can draw it here.
      onCloneEachNode: (clone) => {
        if (clone instanceof HTMLImageElement) clone.decoding = 'sync';
        if (!('style' in clone)) return;
        const copy = clone as HTMLElement;
        if (filtered) copy.style.filter = 'none';
        const lines = Number(copy.style.webkitLineClamp);
        if (lines > 0) copy.setAttribute('style', `${copy.style.cssText} ${cutOffAfter(lines)}`);
      },
    });
    context.sandbox = await loadFrameForDefaults();
    try {
      const copy = await domToForeignObjectSvg(context);
      return await drawCopy(copy, element, scale, placeOn(element, scale));
    } finally {
      destroyContext(context);
    }
  };

  const canvas = await capture(node, filtered ? (child) => !isOverlay(child) : undefined);
  if (!filtered) return toBlob(canvas, format);

  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser gave no canvas to draw on.');
  const place = placeOn(node, scale);
  const pages = node.matches('.yt') ? [node] : [...node.querySelectorAll('.yt')];
  for (const page of pages) {
    const area = place(page.getBoundingClientRect());
    // A page can go on below the image. Blurring would mix its last lines with nothing from there.
    const [x, y] = [Math.max(0, area.x), Math.max(0, area.y)];
    const width = Math.min(canvas.width, area.x + area.width) - x;
    const height = Math.min(canvas.height, area.y + area.height) - y;
    if (width <= 0 || height <= 0) continue;
    const pixels = context.getImageData(x, y, width, height);
    applyLens(pixels, lens, area.width / (page as HTMLElement).offsetWidth);
    context.putImageData(pixels, x, y);
  }
  // Markers were left out until now, so the lens does not change their color.
  for (const overlay of node.querySelectorAll<HTMLElement>('[data-feed-overlay]')) {
    if (overlay.childElementCount === 0) continue;
    const { x, y, width, height } = place(overlay.getBoundingClientRect());
    context.drawImage(await capture(overlay), x, y, width, height);
  }
  return toBlob(canvas, format);
}

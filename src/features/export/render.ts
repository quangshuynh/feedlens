import { applyLens, isLensActive, NO_LENS, type LensSettings } from '@/media/lens';
import { embeddedFontCss } from './fonts';

export type ImageFormat = 'image/png' | 'image/jpeg';

export interface RenderOptions {
  scale: number;
  format: ImageFormat;
  lens?: LensSettings;
}

/** Mobile Safari refuses larger canvases. Other browsers allow far more than anyone can share. */
const isTouchApple = /iphone|ipad/i.test(navigator.userAgent) || navigator.maxTouchPoints > 2;
const MAX_PIXELS = isTouchApple ? 16_000_000 : 100_000_000;

/** The requested scale, or the largest one this browser can draw. */
export function safeScale(width: number, height: number, scale: number): number {
  const largest = Math.sqrt(MAX_PIXELS / (width * height));
  return Math.min(scale, Math.max(0.5, Math.floor(largest * 10) / 10));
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

/** Draws a part of the page as an image, at its natural size times `scale`. */
export async function renderImage(node: HTMLElement, options: RenderOptions): Promise<Blob> {
  const { format, lens = NO_LENS } = options;
  const { createContext, destroyContext, domToCanvas } = await import('modern-screenshot');
  const cssText = await embeddedFontCss();
  const scale = safeScale(node.offsetWidth, node.offsetHeight, options.scale);
  const filtered = isLensActive(lens);

  const capture = async (element: HTMLElement, filter?: (child: Node) => boolean) => {
    const context = await createContext(element, {
      width: element.offsetWidth,
      height: element.offsetHeight,
      scale,
      font: { cssText },
      filter,
      timeout: 20_000,
      // The lens is applied to the finished pixels below. Not every browser can draw it here.
      onCloneEachNode: (clone) => {
        if (filtered && 'style' in clone) (clone as HTMLElement).style.filter = 'none';
      },
    });
    context.sandbox = await loadFrameForDefaults();
    try {
      return await domToCanvas(context);
    } finally {
      destroyContext(context);
    }
  };

  const canvas = await capture(node, filtered ? (child) => !isOverlay(child) : undefined);
  if (!filtered) return toBlob(canvas, format);

  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser gave no canvas to draw on.');
  const outer = node.getBoundingClientRect();
  // The node may be shown smaller than it is, so distances are converted back to its own size.
  const ratio = (node.offsetWidth / outer.width) * scale;
  const place = (element: Element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return {
      x: Math.round((left - outer.left) * ratio),
      y: Math.round((top - outer.top) * ratio),
      width: Math.round(width * ratio),
      height: Math.round(height * ratio),
    };
  };
  const pages = node.matches('.yt') ? [node] : [...node.querySelectorAll('.yt')];
  for (const page of pages) {
    const { x, y, width, height } = place(page);
    if (width === 0 || height === 0) continue;
    const pixels = context.getImageData(x, y, width, height);
    const zoom = (page.getBoundingClientRect().width / (page as HTMLElement).offsetWidth) * ratio;
    applyLens(pixels, lens, zoom);
    context.putImageData(pixels, x, y);
  }
  // Markers were left out until now, so the lens does not change their color.
  for (const overlay of node.querySelectorAll<HTMLElement>('[data-feed-overlay]')) {
    if (overlay.childElementCount === 0) continue;
    const { x, y, width, height } = place(overlay);
    context.drawImage(await capture(overlay), x, y, width, height);
  }
  return toBlob(canvas, format);
}

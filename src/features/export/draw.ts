import { newCanvas } from '@/media/canvas';
import {
  isFlat,
  isMissing,
  middleOf,
  partsOf,
  reducePictures,
  type Area,
  type Box,
} from './pictures';

/** How long pictures may take to arrive. Without them the image is useless. */
const PICTURE_PATIENCE = 15_000;
/** The same for text. Some titles consist of characters that show nothing, so this gives up. */
const TEXT_PATIENCE = 2000;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function overlap(first: Box, second: Box): Box {
  return {
    left: Math.max(first.left, second.left),
    top: Math.max(first.top, second.top),
    right: Math.min(first.right, second.right),
    bottom: Math.min(first.bottom, second.bottom),
  };
}

const NOWHERE: Box = { left: 0, top: 0, right: 0, bottom: 0 };

/** Finds the part of the window through which the content of an element can be seen. */
function viewInto(root: Element): (element: Element) => Box {
  const known = new Map<Element, Box>([[root, root.getBoundingClientRect()]]);
  const viewOf = (element: Element): Box => {
    const found = known.get(element);
    if (found) return found;
    const { overflowX, overflowY, visibility, opacity } = getComputedStyle(element);
    let view = element.parentElement ? viewOf(element.parentElement) : NOWHERE;
    if (visibility !== 'visible' || opacity === '0') view = NOWHERE;
    else if (overflowX !== 'visible' || overflowY !== 'visible') {
      view = overlap(view, element.getBoundingClientRect());
    }
    known.set(element, view);
    return view;
  };
  return viewOf;
}

function* textNodes(root: Element): Generator<Text & { parentElement: Element }> {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (text.parentElement && text.data.trim()) yield text as Text & { parentElement: Element };
  }
}

const toDataUrl = (svg: SVGElement) => {
  // XML allows no control characters, and pasted titles can contain some.
  const text = new XMLSerializer()
    .serializeToString(svg)
    .replace(/\p{Cc}|\p{Cs}|[\uFFFE\uFFFF]/gu, (character) =>
      '\t\n\r'.includes(character) ? character : '',
    );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
};

/**
 * Draws an SVG copy of `node` onto a canvas.
 *
 * Browsers draw such a copy before everything in it is ready, without saying so. WebKit leaves out
 * pictures it is still decoding, and Chromium leaves out text while its font loads. The result is
 * therefore compared with the page, and drawn again until everything has arrived.
 */
export async function drawCopy(
  svg: SVGElement,
  node: HTMLElement,
  scale: number,
  place: (box: Box) => Area,
): Promise<HTMLCanvasElement> {
  reducePictures(svg, node, place);
  const copy = new Image();
  copy.src = toDataUrl(svg);
  await copy.decode();

  const context = newCanvas(
    Math.floor(node.offsetWidth * scale),
    Math.floor(node.offsetHeight * scale),
    { willReadFrequently: true },
  );
  const { canvas } = context;
  const pixelsIn = ({ x, y, width, height }: Area) =>
    context.getImageData(Math.round(x), Math.round(y), Math.ceil(width), Math.ceil(height)).data;
  const viewOf = viewInto(node);

  let pictures = [...node.querySelectorAll('img')].flatMap((picture) => {
    const box = picture.getBoundingClientRect();
    const view = viewOf(picture);
    const [across, down] = [box.width / 4, box.height / 4];
    const inView =
      box.width > 0 &&
      box.left + across >= view.left &&
      box.top + down >= view.top &&
      box.right - across <= view.right &&
      box.bottom - down <= view.bottom;
    if (!inView || picture.naturalWidth === 0) return [];
    const area = place(box);
    return area.width > 0 && area.height > 0 ? [{ area, parts: partsOf(picture, area) }] : [];
  });

  const range = document.createRange();
  let lines = [...textNodes(node)].flatMap((text) => {
    range.selectNodeContents(text);
    const view = viewOf(text.parentElement);
    return [...range.getClientRects()].flatMap((line) => {
      const seen = overlap(line, view);
      // The edge of a line can be empty, so enough of it for one letter has to be in view.
      const readable =
        line.height > 0 &&
        seen.bottom - seen.top >= line.height * 0.75 &&
        seen.right - seen.left >= Math.min(line.width, line.height);
      const area = place(seen);
      return readable && area.width > 0 && area.height > 0 ? [area] : [];
    });
  });

  const start = performance.now();
  for (;;) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(copy, 0, 0, canvas.width, canvas.height);
    pictures = pictures.filter(({ area, parts }) => isMissing(pixelsIn(middleOf(area)), parts));
    lines = lines.filter((area) => isFlat(pixelsIn(area)));
    const waited = performance.now() - start;
    if (pictures.length === 0 && (lines.length === 0 || waited > TEXT_PATIENCE)) return canvas;
    if (waited > PICTURE_PATIENCE) throw new Error('The browser left pictures out of the image.');
    await pause(40);
  }
}

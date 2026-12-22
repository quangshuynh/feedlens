/** An area of the finished image, in pixels. */
export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** An area of the window, as the browser measures it. */
export type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

/** Samples along each side of a picture. */
const GRID = 6;
/** How long pictures may take to arrive. Without them the image is useless. */
const PICTURE_PATIENCE = 15_000;
/** The same for text. Some titles consist of characters that show nothing, so this gives up. */
const TEXT_PATIENCE = 2000;

type Samples = ArrayLike<number>;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function newCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser gave no canvas to draw on.');
  return context;
}

/** One color all over, apart from what compression does to it. */
export function isFlat(samples: Samples): boolean {
  const lowest = [255, 255, 255];
  const highest = [0, 0, 0];
  for (let index = 0; index < samples.length; index += 1) {
    const channel = index % 4;
    if (channel === 3) continue;
    const value = samples[index] as number;
    const low = Math.min(lowest[channel] as number, value);
    const high = Math.max(highest[channel] as number, value);
    if (high - low > 4) return false;
    lowest[channel] = low;
    highest[channel] = high;
  }
  return true;
}

/** The samples that let nothing shine through. */
function solidPart(samples: Samples): number[] {
  const values = Array.from(samples);
  return values.filter((_, index) => (values[index - (index % 4) + 3] as number) > 250);
}

/**
 * Whether an area is still empty although a picture belongs there. An empty area shows a single
 * color. Pictures that are a single color themselves have to be told apart by which one it is.
 *
 * Where a picture is transparent, there is no telling which color to expect. One without anything
 * solid in it therefore never counts as missing.
 */
export function isMissing(drawn: Samples, original: Samples): boolean {
  if (!isFlat(drawn)) return false;
  const solid = solidPart(original);
  if (solid.length === 0) return false;
  if (!isFlat(solid)) return true;
  return [0, 1, 2].some(
    (channel) => Math.abs((drawn[channel] as number) - (solid[channel] as number)) > 24,
  );
}

/** Colors from the middle half of an area, where nothing lies on top of a picture. */
function sampleMiddle(source: CanvasImageSource, { x, y, width, height }: Area): Samples {
  const context = newCanvas(GRID, GRID);
  const middle = [x + width / 4, y + height / 4, width / 2, height / 2] as const;
  context.drawImage(source, ...middle, 0, 0, GRID, GRID);
  return context.getImageData(0, 0, GRID, GRID).data;
}

/** The part of a picture its box shows. It reaches past the picture where bars fill the box. */
function shownPart(picture: HTMLImageElement, box: Area): Area {
  const { naturalWidth, naturalHeight } = picture;
  const fits = getComputedStyle(picture).objectFit === 'contain' ? Math.min : Math.max;
  const scale = fits(box.width / naturalWidth, box.height / naturalHeight);
  const [width, height] = [box.width / scale, box.height / scale];
  return { x: (naturalWidth - width) / 2, y: (naturalHeight - height) / 2, width, height };
}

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
  const copy = new Image();
  copy.src = toDataUrl(svg);
  await copy.decode();

  const context = newCanvas(
    Math.floor(node.offsetWidth * scale),
    Math.floor(node.offsetHeight * scale),
  );
  const { canvas } = context;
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
    return [{ area, original: sampleMiddle(picture, shownPart(picture, area)) }];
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
    pictures = pictures.filter(({ area, original }) =>
      isMissing(sampleMiddle(canvas, area), original),
    );
    lines = lines.filter(({ x, y, width, height }) =>
      isFlat(context.getImageData(x, y, width, height).data),
    );
    const waited = performance.now() - start;
    if (pictures.length === 0 && (lines.length === 0 || waited > TEXT_PATIENCE)) return canvas;
    if (waited > PICTURE_PATIENCE) throw new Error('The browser left pictures out of the image.');
    await pause(40);
  }
}

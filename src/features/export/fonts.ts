/**
 * Exported images are drawn from a copy of the page that cannot load anything itself, so fonts
 * have to travel inside it. Each family is split into many files by script. Embedding only the
 * files this page has already used keeps exports quick, and they cover every character shown.
 */

const embedded = new Map<string, Promise<string>>();

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('A font could not be read.'));
    reader.readAsDataURL(blob);
  });
}

function embed(url: string): Promise<string> {
  let pending = embedded.get(url);
  if (!pending) {
    pending = fetch(url).then(async (response) => toDataUrl(await response.blob()));
    pending.catch(() => embedded.delete(url));
    embedded.set(url, pending);
  }
  return pending;
}

/** Browsers write the same range with different capitals, spacing and leading zeros. */
const normalizeRange = (range: string) =>
  range
    .toUpperCase()
    .replace(/\s/g, '')
    .replace(/(U\+|-)0+(?=[\dA-F])/g, '$1');

const faceKey = (family: string, weight: string, style: string, range: string) =>
  [family.replace(/["']/g, ''), weight, style, normalizeRange(range)].join('|');

function fontRules(): { rule: CSSFontFaceRule; base: string }[] {
  return [...document.styleSheets].flatMap((sheet) => {
    try {
      const base = sheet.href ?? document.baseURI;
      return [...sheet.cssRules]
        .filter((rule) => rule instanceof CSSFontFaceRule)
        .map((rule) => ({ rule, base }));
    } catch {
      // Browser extensions can add style sheets that pages are not allowed to read.
      return [];
    }
  });
}

export async function embeddedFontCss(): Promise<string> {
  await document.fonts.ready;
  const used = new Set(
    [...document.fonts]
      .filter(({ status }) => status === 'loaded')
      .map(({ family, weight, style, unicodeRange }) =>
        faceKey(family, weight, style, unicodeRange),
      ),
  );
  const faces = fontRules().map(async ({ rule: { style }, base }) => {
    const read = (name: string) => style.getPropertyValue(name);
    const [family, weight, slant] = [read('font-family'), read('font-weight'), read('font-style')];
    const range = read('unicode-range');
    if (!used.has(faceKey(family, weight || 'normal', slant || 'normal', range))) return '';
    const source = /url\(["']?([^"')]+)["']?\)/.exec(read('src'))?.[1];
    if (!source) return '';
    const stretch = read('font-stretch');
    return `@font-face{font-family:${family};font-weight:${weight};font-style:${slant};${
      stretch && `font-stretch:${stretch};`
    }${range && `unicode-range:${range};`}src:url(${await embed(new URL(source, base).href)})}`;
  });
  return (await Promise.all(faces)).join('\n');
}

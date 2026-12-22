/**
 * Draws every logo and icon file from the shapes in src/brand, so they can never drift apart.
 *
 *   node scripts/brand/generate.mjs
 *
 * The social image contains the real landing page demo, so it starts a development server.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { AMBER, BRACKET_PATH, FRAME } from '../../src/brand/mark.ts';
import { WORDMARK_PATH, WORDMARK_WIDTH } from '../../src/brand/wordmark.ts';

const INK = { onLight: '#1a1a1a', onDark: '#efefef' };
const GRAPHITE = '#1f1f1f';
const LOGO_WIDTH = 74 + WORDMARK_WIDTH + 2;

const frame = `<rect x="${FRAME.x}" y="${FRAME.y}" width="${FRAME.width}" height="${FRAME.height}" rx="${FRAME.rx}" fill="${AMBER}"/>`;
const mark = (ink) => `<path fill="${ink}" d="${BRACKET_PATH}"/>${frame}`;
const svg = (width, body, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 64"${extra}>${body}</svg>\n`;

const logomark = (ink) => svg(64, mark(ink), ' role="img" aria-label="FeedLens"');
const logo = (ink) =>
  svg(
    LOGO_WIDTH,
    `${mark(ink)}<path fill="${ink}" transform="translate(74 49.5)" d="${WORDMARK_PATH}"/>`,
    ' role="img" aria-label="FeedLens"',
  );

/** Browser tabs can be light or dark, and an SVG icon can tell which. */
const favicon = svg(
  64,
  `<style>path{fill:${INK.onLight}}@media(prefers-color-scheme:dark){path{fill:${INK.onDark}}}</style><path d="${BRACKET_PATH}"/>${frame}`,
);

/** Icons for places that need a solid background. `inset` is the space around the mark. */
const tile = (size, inset, radius = 0) => {
  const drawn = size - inset * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${GRAPHITE}"/><svg x="${inset}" y="${inset}" width="${drawn}" height="${drawn}" viewBox="0 0 64 64">${mark(INK.onDark)}</svg></svg>`;
};

async function rasterize(browser, width, height, html, scale = 1) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  await page.setContent(`<style>*{margin:0}svg,img{display:block}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ omitBackground: true });
  await context.close();
  return png;
}

/** The first screen of the landing page demo, at twice its size. */
async function captureDemo(browser, address) {
  const context = await browser.newContext({
    viewport: { width: 1288, height: 900 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(`${address}#/home`);
  const demo = page.getByRole('img', { name: /^Simulated YouTube home page/ });
  await demo.waitFor();
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  const image = await demo.screenshot();
  const font = await page.evaluate(async () => {
    const face = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .find((rule) => rule instanceof CSSFontFaceRule && /latin-wdth/.test(rule.cssText));
    const source = /url\("([^"]+)"\)/.exec(face.style.getPropertyValue('src'))[1];
    const bytes = new Uint8Array(await (await fetch(source)).arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  });
  await context.close();
  return { image: image.toString('base64'), font };
}

const socialImage = ({ image, font }) => `
<style>
  @font-face { font-family: 'Instrument Sans'; font-weight: 400 700; src: url(data:font/woff2;base64,${font}); }
  body { width: 1200px; height: 630px; overflow: hidden; background: #3d3d3d; color: ${INK.onDark}; }
  header { display: flex; align-items: center; justify-content: space-between; height: 196px; padding: 0 56px; background: ${GRAPHITE}; }
  h1 { font: 500 58px/1.04 'Instrument Sans'; letter-spacing: -0.028em; }
  header svg { width: 292px; }
  img { width: 1088px; margin: 32px auto 0; box-shadow: 0 10px 40px rgb(0 0 0 / 0.35); }
</style>
<header><h1>See how your next<br>video stands out</h1>${logo(INK.onDark)}</header>
<img src="data:image/png;base64,${image}">`;

const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'warn' });
await server.listen();
const browser = await chromium.launch();
try {
  await mkdir('public', { recursive: true });
  await mkdir('docs/brand', { recursive: true });
  const demo = await captureDemo(browser, 'http://localhost:5199/feedlens/');
  await Promise.all([
    writeFile('public/favicon.svg', favicon),
    writeFile('docs/brand/logomark-light.svg', logomark(INK.onLight)),
    writeFile('docs/brand/logomark-dark.svg', logomark(INK.onDark)),
    writeFile('docs/brand/logo-light.svg', logo(INK.onLight)),
    writeFile('docs/brand/logo-dark.svg', logo(INK.onDark)),
    writeFile('public/favicon-48.png', await rasterize(browser, 48, 48, tile(48, 7, 9))),
    writeFile('public/apple-touch-icon.png', await rasterize(browser, 180, 180, tile(180, 34))),
    writeFile('public/social.png', await rasterize(browser, 1200, 630, socialImage(demo))),
  ]);
  console.log('Brand files written to public/ and docs/brand/.');
} finally {
  await browser.close();
  await server.close();
}

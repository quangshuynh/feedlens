/**
 * Takes the pictures in docs/screenshots from the production build.
 *
 *   npm run build
 *   npm run screenshots                  all of them
 *   npm run screenshots -- lens phone    only those whose names start like this
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const OUT = 'docs/screenshots';
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 };
const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1.5, hasTouch: true };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true };

const LONG_TITLE =
  'I Restored a $12 Camera Lens From a Flea Market and It Beat My $2,000 New One in Every Single Test';

const press = (key) => (page) => page.keyboard.press(key);

const compare = (view) => async (page) => {
  await page.getByRole('link', { name: 'Compare' }).click();
  await page.getByRole('radio', { name: view }).click();
};

const phoneTab = (name) => async (page) => {
  const tabs = page.getByRole('navigation', { name: 'Workspace' });
  await tabs.getByText(name, { exact: true }).tap();
};

async function pickLens(page) {
  await page.getByRole('button', { name: 'Lens', exact: true }).click();
  await page.getByRole('radio', { name: 'Two tones' }).click();
}

async function measureContrast(page) {
  await page
    .getByRole('region', { name: 'Details' })
    .getByRole('button', { name: 'Measure contrast' })
    .click();
}

async function compareLongTitles(page) {
  const title = page.getByRole('textbox', { name: 'Title', exact: true });
  await title.fill(LONG_TITLE);
  await compare('Titles')(page);
}

async function blindTest(page) {
  await page.getByRole('link', { name: 'Compare' }).click();
  await page.getByRole('button', { name: 'Blind test' }).click();
  await page.getByRole('button', { name: 'I would click this' }).first().click();
}

async function openFeedbackSheet(page) {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await page.getByRole('radio', { name: /^Feedback sheet/ }).click();
  await page.locator('button:enabled', { hasText: 'Download PNG' }).waitFor();
}

/** A few projects of the same fictional channel, so the page looks used. */
async function severalProjects(page) {
  for (const [name, art] of [
    ['Desk fan', 'desk-fan'],
    ['Tube radio', 'radio'],
    ['Typewriter', 'typewriter'],
  ]) {
    await page.getByRole('button', { name: 'New project' }).first().click();
    const title = page.getByRole('button', { name: 'Untitled project' });
    await title.waitFor();
    await page
      .getByLabel('Add thumbnails as variations')
      .setInputFiles(`src/samples/art/uploads/${art}.webp`);
    await page.getByRole('button', { name: 'Remove thumbnail' }).waitFor();
    await title.click();
    await page.getByRole('textbox', { name: 'Project name' }).fill(name);
    await page.keyboard.press('Enter');
    await page.getByText('Saved', { exact: true }).waitFor();
  }
  await page.getByRole('link', { name: 'All projects' }).click();
}

const SHOTS = {
  'front-page': { ...DESKTOP, theme: 'light', start: 'front page' },
  'workspace-dark': { ...DESKTOP, theme: 'dark' },
  'workspace-light': { ...DESKTOP, theme: 'light', steps: press('Shift+Digit2') },
  'suggested-videos': { ...DESKTOP, theme: 'dark', steps: press('Shift+Digit3') },
  'channel-videos': { ...DESKTOP, theme: 'light', steps: press('Shift+Digit4') },
  'phone-page': { ...DESKTOP, theme: 'dark', steps: press('d') },
  lens: { ...DESKTOP, theme: 'dark', steps: pickLens },
  contrast: { ...DESKTOP, theme: 'light', steps: measureContrast },
  collections: {
    ...DESKTOP,
    theme: 'dark',
    steps: (page) => page.getByRole('button', { name: 'Collections' }).click(),
  },
  'compare-cards': { ...DESKTOP, theme: 'light', steps: compare('Cards') },
  'compare-feed': { ...DESKTOP, theme: 'dark', steps: compare('In feed') },
  'compare-sizes': { ...DESKTOP, theme: 'light', steps: compare('Sizes') },
  'compare-titles': { ...DESKTOP, theme: 'dark', steps: compareLongTitles },
  'blind-test': { ...DESKTOP, theme: 'dark', steps: blindTest },
  export: { ...DESKTOP, theme: 'dark', steps: openFeedbackSheet },
  projects: { ...DESKTOP, theme: 'light', steps: severalProjects },
  tablet: { ...TABLET, theme: 'light' },
  'phone-edit': { ...PHONE, theme: 'dark', steps: phoneTab('Edit') },
  'phone-preview': { ...PHONE, theme: 'light', steps: phoneTab('Preview') },
  'phone-feed': { ...PHONE, theme: 'dark', steps: phoneTab('Feed') },
  'phone-compare': { ...PHONE, theme: 'light', steps: phoneTab('Compare') },
  // Not a picture of the screen, but the file that the export saves.
  'feedback-sheet': { ...DESKTOP, theme: 'light', steps: openFeedbackSheet, download: true },
};

/** Browsers take screenshots as PNG. WebP needs a fraction of the space. */
async function toWebp(converter, png) {
  const data = await converter.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.88).split(',')[1];
  }, png.toString('base64'));
  return Buffer.from(data, 'base64');
}

async function take(browser, address, { theme, start, steps, download, ...device }) {
  const context = await browser.newContext({
    ...device,
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto(`${address}#/home`);
  if (start !== 'front page') {
    await page.getByRole('button', { name: 'Open the sample project' }).first().click();
    await page.getByLabel('Add thumbnails as variations').waitFor({ state: 'attached' });
  }
  await steps?.(page);
  if (download) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PNG' }).click(),
    ]);
    const image = await readFile(await file.path());
    await context.close();
    return image;
  }
  // Images fade in, and the header says "Saving" for a moment.
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  const image = await page.screenshot();
  await context.close();
  return image;
}

const wanted = process.argv.slice(2);
const names = Object.keys(SHOTS).filter(
  (name) => wanted.length === 0 || wanted.some((start) => name.startsWith(start)),
);

const server = await preview({ preview: { host: '127.0.0.1', port: 46380 }, logLevel: 'warn' });
const browser = await chromium.launch();
try {
  await mkdir(OUT, { recursive: true });
  const converter = await browser.newPage();
  for (const name of names) {
    const image = await take(browser, server.resolvedUrls.local[0], SHOTS[name]);
    const webp = await toWebp(converter, image);
    await writeFile(`${OUT}/${name}.webp`, webp);
    console.log(`${name}.webp  ${Math.round(webp.length / 1024)} KB`);
  }
} finally {
  await browser.close();
  await server.close();
}

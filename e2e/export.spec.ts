import type { Locator, Page } from '@playwright/test';
import { download } from './support/feedlens';
import {
  BLACK,
  compareImages,
  contrastIn,
  endOfText,
  inspectImage,
  png,
  RED,
  ring,
  thumbnail,
  WHITE,
} from './support/images';
import { expect, test } from './support/test';

const KINDS = ['Feed', 'Video card', 'Side by side', 'Feedback sheet'] as const;

async function boxOf(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error('The element is not visible.');
  return box;
}

/** Downloads the image and compares it with what the dialog shows. */
async function expectSameAsPreview(page: Page, dialog: Locator) {
  const save = dialog.getByRole('button', { name: 'Download PNG' });
  const file = await download(page, () => save.click());
  await expect(save).toBeEnabled();
  const area = (await dialog.locator('[data-export-image]').boundingBox()) ?? undefined;
  const { mean, off } = await compareImages(
    page,
    await page.screenshot({ clip: area }),
    file.buffer,
  );
  expect(mean, 'average difference').toBeLessThan(6);
  expect(off, 'share of clearly different areas').toBeLessThan(0.01);
  return file;
}

for (const kind of KINDS) {
  test(`the ${kind.toLowerCase()} image looks like its preview`, async ({ page, app }) => {
    await page.setViewportSize({ width: 1500, height: 1000 });
    await app.openSample();
    const dialog = await app.openExport(kind);
    const preview = dialog.locator('[data-export-image]');
    await expect(preview.locator('img').first()).toBeVisible();

    const file = await expectSameAsPreview(page, dialog);
    // Read last, because the dialog measures a new kind of image a moment after it was chosen.
    const size = await dialog.getByText(/^\d+ × \d+ pixels$/).innerText();
    expect(file.name).toMatch(/^sample-project-(home|card|comparison|sheet)\.png$/);
    const { width, height } = await inspectImage(page, {
      buffer: file.buffer,
      mimeType: 'image/png',
    });
    expect(`${width} × ${height} pixels`).toBe(size);
  });
}

test('a title that is cut off ends with the same ellipsis in the image', async ({ page, app }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await app.openSample();
  await app.title.fill(
    'I Restored a $12 Camera Lens From a Flea Market and It Beat My New One Twice',
  );
  const dialog = await app.openExport('Video card');
  const file = await download(page, () =>
    dialog.getByRole('button', { name: 'Download PNG' }).click(),
  );
  const card = await boxOf(dialog.locator('[data-export-image]'));
  const { x, y, width, height } = await boxOf(
    dialog.locator('[data-export-image] [data-yt-title]'),
  );
  const lastLine = { x, y: y + height / 2, width, height: height / 2 };
  const shown = await endOfText(page, await page.screenshot({ clip: card }), lastLine, card);
  const exported = await endOfText(page, file.buffer, lastLine, card);
  expect(shown).toBeGreaterThan(0.5);
  expect(Math.abs(exported - shown)).toBeLessThan(0.01);
});

test('fine details in a small picture are smooth', async ({ page, app }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await app.startProject();
  // Lines of one pixel. Skipping some of them leaves stripes, blending them gives an even gray.
  await app.addThumbnails(png('lines.png', [1280, 720], (x) => (x % 2 === 0 ? BLACK : WHITE)));
  const dialog = await app.openExport('Video card');
  await dialog.getByRole('radio', { name: '1×' }).click();
  const file = await download(page, () =>
    dialog.getByRole('button', { name: 'Download PNG' }).click(),
  );
  const card = await boxOf(dialog.locator('[data-export-image]'));
  const { x, y, width, height } = await boxOf(dialog.locator('[data-export-image] img').first());
  const [across, down] = [width / 4, height / 4];
  const middle = { x: x + across, y: y + down, width: across * 2, height: down * 2 };
  expect(await contrastIn(page, file.buffer, middle, card)).toBeLessThan(25);
});

test('a picture of almost one color is not taken for a missing one', async ({ page, app }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await app.startProject();
  await app.addThumbnails(
    png('almost-plain.png', [1280, 720], (x, y) => (y < 520 || (x + y) % 3 ? RED : BLACK)),
  );
  await expectSameAsPreview(page, await app.openExport('Video card'));
});

test('a lens looks the same in the image as on the screen', async ({ page, app }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await app.openSample();
  // The dark theme has the translucent grays that a filter on the page can get wrong.
  await page.keyboard.press('t');
  await expect(app.stage.locator('[data-yt-theme="dark"]')).toBeVisible();
  await page.getByRole('button', { name: 'Lens', exact: true }).click();
  await page.getByRole('radio', { name: 'Five tones' }).click();
  await page.keyboard.press('Escape');
  await expectSameAsPreview(page, await app.openExport('Feed'));
});

test('a blurred page is blurred down to its last line', async ({ page, app }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await app.openSample();
  await page.getByRole('button', { name: 'Lens', exact: true }).click();
  await page.getByRole('slider', { name: 'Blur' }).press('End');
  await page.keyboard.press('Escape');
  const dialog = await app.openExport('Feed');
  const { buffer } = await expectSameAsPreview(page, dialog);

  const clip = (await dialog.locator('[data-export-image]').boundingBox()) ?? undefined;
  const lowest = async (image: Buffer) =>
    (await inspectImage(page, { buffer: image, mimeType: 'image/png' }, 0.005)).average;
  const [shown, exported] = [await lowest(await page.screenshot({ clip })), await lowest(buffer)];
  exported.forEach((value, channel) =>
    expect(Math.abs(value - (shown[channel] ?? 0))).toBeLessThan(12),
  );
});

test('a channel picture can be transparent', async ({ page, app }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await app.startProject();
  await app.addThumbnails(thumbnail('all-red'));
  await app.details.getByLabel('Choose a channel picture').setInputFiles(ring('logo'));
  await expect(app.own.locator('img')).toHaveCount(2);
  await expectSameAsPreview(page, await app.openExport('Video card'));
});

test('format, size and page length are choices', async ({ page, app }) => {
  await app.openSample();
  const dialog = await app.openExport('Feed');
  const describe = async () => {
    const text = await dialog.getByText(/^\d+ × \d+ pixels$/).innerText();
    return text.match(/\d+/g)?.map(Number) as [number, number];
  };
  const [width, height] = await describe();
  await dialog.getByRole('radio', { name: '1×' }).click();
  await expect.poll(describe).toEqual([Math.round(width / 2), Math.round(height / 2)]);
  await dialog.getByRole('switch', { name: 'Include the whole page' }).click();
  await expect.poll(async () => (await describe())[1]).toBeGreaterThan(height / 2);

  await dialog.getByRole('radio', { name: 'JPEG' }).click();
  const file = await download(page, () =>
    dialog.getByRole('button', { name: 'Download JPEG' }).click(),
  );
  expect(file.name).toBe('sample-project-home.jpg');
  expect(file.buffer.subarray(0, 3).toString('hex')).toBe('ffd8ff');
});

test('images carry no FeedLens mark unless someone turns it on', async ({ page, app }) => {
  await app.openSample();
  const dialog = await app.openExport('Feed');
  const preview = dialog.locator('[data-export-image]');
  await expect(preview).not.toContainText(/FeedLens/i);
  await expect(preview.locator('[data-own-marker]')).toHaveCount(0);
  for (const kind of ['Video card', 'Side by side', 'Feedback sheet']) {
    await dialog.getByRole('radio', { name: new RegExp(`^${kind}`) }).click();
    await expect(preview).not.toContainText(/FeedLens/i);
  }
  await dialog.getByRole('switch', { name: 'Mention FeedLens' }).click();
  await expect(preview).toContainText('FeedLens');
  await dialog.getByRole('textbox', { name: 'Question' }).fill('Left or right?');
  await expect(preview).toContainText('Left or right?');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('a lens can stay in the image or be left out', async ({ page, app }) => {
  await app.openSample();
  await page.keyboard.press('g');
  const dialog = await app.openExport('Video card');
  const keep = dialog.getByRole('switch', { name: 'Keep the current lens' });
  const save = () =>
    download(page, () => dialog.getByRole('button', { name: 'Download PNG' }).click());
  const saturation = async () =>
    (await inspectImage(page, { ...(await save()), mimeType: 'image/png' })).saturation;

  await expect(keep).toBeChecked();
  expect(await saturation()).toBeLessThan(6);
  await expect(dialog.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
  await keep.click();
  expect(await saturation()).toBeGreaterThan(60);
});

test('an image can be copied straight to the clipboard', async ({
  page,
  app,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test read the clipboard.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await app.openSample();
  const dialog = await app.openExport('Video card');
  await dialog.getByRole('button', { name: 'Copy image' }).click();
  await expect(app.notices).toContainText('Image copied. Paste it anywhere.');
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const blob = await item?.getType('image/png');
    return blob ? { type: blob.type, bytes: blob.size } : null;
  });
  expect(copied?.type).toBe('image/png');
  expect(copied?.bytes).toBeGreaterThan(20_000);

  // The same image pastes back into FeedLens with a real key press.
  await page.keyboard.press('Escape');
  await app.stage.focus();
  await page.keyboard.press('ControlOrMeta+v');
  await expect(app.notices).toContainText('Added as variation D.');
});

test('uploaded images are part of the export', async ({ page, app }) => {
  await app.startProject();
  await app.addThumbnails(thumbnail('all-red'));
  const dialog = await app.openExport('Video card');
  const file = await download(page, () =>
    dialog.getByRole('button', { name: 'Download PNG' }).click(),
  );
  const { average } = await inspectImage(page, { buffer: file.buffer, mimeType: 'image/png' });
  expect(average[0] - average[2]).toBeGreaterThan(40);
});

test('an image of the comparison follows the lab only while the lab is open', async ({
  page,
  app,
}) => {
  await app.openSample();
  const mode = page.getByRole('navigation', { name: 'Mode' });
  const settings = page.getByRole('group', { name: 'Comparison settings' });
  /** How many different titles and thumbnails the image shows. */
  const contents = async () => {
    await app.openExport('Side by side');
    // Not looked up through the dialog. Reading a list from there makes Playwright work out the
    // name of the dialog inside the page, and its Firefox crashes over that.
    const cards = page.locator('[data-export-image] li');
    await expect(cards.locator('[data-yt-thumb] img').first()).toBeVisible();
    const titles = await cards.locator('[data-yt-title]:visible').allTextContents();
    const pictures = await cards
      .locator('[data-yt-thumb] img')
      .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).src));
    await page.keyboard.press('Escape');
    return { titles: new Set(titles).size, pictures: new Set(pictures).size };
  };

  await mode.getByRole('link', { name: 'Compare' }).click();
  await page.getByRole('radio', { name: 'Titles' }).click();
  expect(await contents()).toEqual({ titles: 3, pictures: 1 });
  await page.getByRole('radio', { name: 'Cards' }).click();
  await app.chooseFromMenu(settings.getByRole('button', { name: 'Variations' }), 'Thumbnails');
  await page.getByRole('button', { name: 'Hide titles to judge thumbnails' }).click();
  expect(await contents()).toEqual({ titles: 0, pictures: 3 });

  await mode.getByRole('link', { name: 'Preview' }).click();
  expect(await contents()).toEqual({ titles: 3, pictures: 3 });
});

test('side by side needs two variations and says so', async ({ app }) => {
  await app.startProject();
  const dialog = await app.openExport('Side by side');
  await expect(dialog.getByRole('heading', { name: 'There is only one variation' })).toBeVisible();
});

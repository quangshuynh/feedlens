import { thumbnail } from './support/images';
import { expect, test } from './support/test';

test('the whole path from the front page to an export works without a mouse', async ({
  page,
  app,
  browserName,
}) => {
  // Safari on a Mac tabs to links only with Option held, and WebKit follows it everywhere.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.goto('#/home');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press(tab);
  await expect(page.getByRole('button', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press(tab);
  await expect(page.getByRole('button', { name: 'Start creating' }).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(app.strip).toBeVisible();

  await app.title.focus();
  await page.keyboard.type('Typed without a mouse');
  await expect(app.own.locator('[data-yt-title]')).toHaveText('Typed without a mouse');

  await page.keyboard.press('ControlOrMeta+e');
  const dialog = page.getByRole('dialog', { name: 'Export' });
  await expect(dialog).toBeVisible();
  // Focus stays inside the dialog, and comes back to the title when it closes.
  for (let step = 0; step < 25; step += 1) {
    await page.keyboard.press(tab);
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(app.title).toBeFocused();
});

test('closing a dialog gives the keyboard back to where it was', async ({ page, app }) => {
  await app.openSample();
  const collections = app.feed.getByRole('button', { name: 'Collections' });
  await collections.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Collections' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(collections).toBeFocused();

  // The menu that opened this dialog is gone by then, so its button takes over.
  const add = app.feed.getByRole('button', { name: 'Add video' });
  await app.chooseFromMenu(add, 'From YouTube links');
  await expect(page.getByRole('dialog', { name: 'Import from YouTube' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(add).toBeFocused();

  await app.saved();
  await page.goto('#/projects');
  const options = page.getByRole('button', { name: 'Options for Sample project' });
  await app.chooseFromMenu(options, 'Delete');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(options).toBeFocused();
});

test('single keys change the preview', async ({ page, app }) => {
  await app.openSample();
  await app.stage.focus();
  const simulated = app.stage.locator('[data-yt-theme]');
  const theme = await simulated.getAttribute('data-yt-theme');
  const names = ['Home', 'Search results', 'Suggested videos', 'Channel videos', 'Subscriptions'];
  for (const [index, name] of names.entries()) {
    await page.keyboard.press(`Shift+Digit${index + 1}`);
    await expect(app.stage).toHaveAccessibleName(`Simulated YouTube page: ${name}`);
  }
  await page.keyboard.press('d');
  await expect(simulated).toHaveAttribute('data-yt-device', 'mobile');
  await page.keyboard.press('t');
  await expect(simulated).not.toHaveAttribute('data-yt-theme', theme ?? '');
  await page.keyboard.press('m');
  await expect(page.locator('[data-own-marker]')).toHaveCount(0);
  await page.keyboard.press('g');
  await expect(page.getByRole('button', { name: 'Lens: Grayscale' })).toBeVisible();

  await page.keyboard.press('3');
  await expect(app.details.getByRole('heading', { name: 'Variation C' })).toBeVisible();
  await page.keyboard.press(']');
  await expect(app.details.getByRole('heading', { name: 'Variation A' })).toBeVisible();
  await page.keyboard.press('[');
  await expect(app.details.getByRole('heading', { name: 'Variation C' })).toBeVisible();

  await page.keyboard.press('c');
  await expect(page).toHaveURL(/\/compare$/);
  await page.keyboard.press('c');
  await expect(page).not.toHaveURL(/\/compare$/);
});

test('typing never triggers shortcuts, and they can be turned off', async ({ page, app }) => {
  await app.startProject();
  await app.title.focus();
  await page.keyboard.type('dtmgc 123 [r]?');
  await expect(app.title).toHaveValue('dtmgc 123 [r]?');
  await expect(app.stage.locator('[data-yt-device="desktop"]')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await app.stage.focus();
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await dialog.getByRole('switch', { name: 'Single-key shortcuts' }).click();
  await page.keyboard.press('Escape');
  await app.stage.focus();
  await page.keyboard.press('d');
  await expect(app.stage.locator('[data-yt-device="desktop"]')).toBeVisible();
  await page.keyboard.press('ControlOrMeta+e');
  await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible();
});

test('variations move with the keyboard and the change is announced', async ({ page, app }) => {
  await app.openSample();
  await app.variations('A').focus();
  await page.keyboard.press('Alt+ArrowRight');
  await expect(app.variations().nth(1)).toHaveAccessibleName(/^Variation A: /);
  await expect(app.variations('A')).toBeFocused();
  await expect(page.getByText('Variation A is now number 2')).toBeAttached();
});

test('panels can be resized and hidden with the keyboard, and stay that way', async ({
  page,
  app,
}) => {
  await app.startProject();
  const width = async () => (await app.details.boundingBox())?.width ?? 0;
  const before = await width();
  await page.getByRole('separator', { name: 'Details width' }).focus();
  for (let step = 0; step < 3; step += 1) await page.keyboard.press('ArrowLeft');
  expect(await width()).toBeGreaterThan(before);
  const resized = await width();
  await page.getByRole('button', { name: 'Hide feed list' }).click();
  await expect(app.feed).toHaveCount(0);
  await app.addThumbnails(thumbnail('any'));
  await app.saved();
  await page.reload();
  await expect(app.details).toBeVisible();
  expect(await width()).toBeCloseTo(resized, 0);
  await expect(app.feed).toHaveCount(0);
});

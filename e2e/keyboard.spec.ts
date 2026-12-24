import type { Locator } from '@playwright/test';
import { pasteInto, tabKey } from './support/feedlens';
import { thumbnail } from './support/images';
import { expect, test } from './support/test';

/** Safari does not focus a button that is clicked, so these are pressed with the keyboard. */
async function press(control: Locator, key = 'Enter'): Promise<void> {
  await control.focus();
  await control.press(key);
}

async function pressInMenu(trigger: Locator, item: string): Promise<void> {
  await press(trigger);
  await press(trigger.page().getByRole('menuitem', { name: item, exact: true }));
}

test('the whole path from the front page to an export works without a mouse', async ({
  page,
  app,
  browserName,
}) => {
  const tab = tabKey(browserName);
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
  await page.getByRole('button', { name: 'Feed list' }).click();
  await expect(app.feed).toHaveCount(0);
  await app.addThumbnails(thumbnail('any'));
  await app.saved();
  await page.reload();
  await expect(app.details).toBeVisible();
  expect(await width()).toBeCloseTo(resized, 0);
  await expect(app.feed).toHaveCount(0);
});

test('shortcuts and pasted links still work after choosing a file', async ({ page, app }) => {
  await app.startProject();
  // Browsers leave the keyboard on the field that opened the file dialog.
  await app.details.getByLabel('Choose a thumbnail').focus();
  await page.keyboard.press('d');
  await expect(app.stage.locator('[data-yt-device="mobile"]')).toBeVisible();
  await pasteInto(page, { text: 'https://www.youtube.com/watch?v=aBcDeFgHiJ0' });
  await expect(page.getByRole('dialog', { name: 'Import from YouTube' })).toBeVisible();
});

test('Alt and an arrow never leave the page, also at the ends of a list', async ({ page, app }) => {
  await app.openSample();
  // Browsers go back and forward with these keys, unless the page says that it used them.
  await page.evaluate(() => {
    const seen: boolean[] = [];
    Object.assign(window, { seen });
    window.addEventListener('keydown', (event) => {
      if (event.altKey && event.key.startsWith('Arrow')) seen.push(event.defaultPrevented);
    });
  });
  await press(app.variations('A'), 'Alt+ArrowLeft');
  await press(app.variations('C'), 'Alt+ArrowRight');
  expect(await page.evaluate(() => (window as unknown as { seen: boolean[] }).seen)).toEqual([
    true,
    true,
  ]);
  await expect(app.variations().first()).toHaveAccessibleName(/^Variation A: /);
});

test.describe('the keyboard keeps its place when the control it was on goes away', () => {
  test('among the variations and in notices', async ({ page, app }) => {
    await app.openSample();
    const options = (name: string) =>
      app.strip.getByRole('button', { name: `Options for variation ${name}` });
    await pressInMenu(options('B'), 'Rename');
    await expect(app.strip.getByLabel('Variation name')).toBeFocused();
    await page.keyboard.type('Split');
    await page.keyboard.press('Enter');
    await expect(options('Split')).toBeFocused();

    await pressInMenu(options('Split'), 'Delete');
    await expect(options('C')).toBeFocused();
    await press(app.notices.getByRole('button', { name: 'Undo' }));
    await expect(app.variations('Split')).toBeVisible();
    await expect(options('C')).toBeFocused();

    // The last one has nothing after it.
    await pressInMenu(options('C'), 'Delete');
    await expect(options('Split')).toBeFocused();
  });

  test('in the feed list and the details', async ({ page, app }) => {
    await app.openSample();
    const row = (index: number) => app.rows().nth(index).getByRole('button');
    const next = await row(1).last().getAttribute('aria-label');
    await pressInMenu(row(0).last(), 'Remove');
    await expect(row(0).last()).toHaveAccessibleName(next ?? '');
    await expect(row(0).last()).toBeFocused();

    // The first row is the creator's own video now.
    await press(row(1).first());
    await press(app.details.getByRole('button', { name: 'Back to your video' }));
    await expect(app.details.getByRole('heading', { name: 'Variation A' })).toBeVisible();
    await expect(app.details.locator(':focus')).toHaveCount(1);

    await press(app.details.getByRole('button', { name: 'Remove thumbnail' }));
    await expect(app.details.getByLabel('Choose a thumbnail')).toBeFocused();

    await page.keyboard.press('g');
    await press(page.getByRole('button', { name: 'Remove lens' }));
    await expect(page.getByRole('button', { name: 'Lens', exact: true })).toBeFocused();
  });

  test('on the projects page', async ({ page, app }) => {
    await app.startProject();
    await app.saved();
    await page.goto('#/projects');
    const options = (name: string) =>
      page.getByRole('button', { name: `Options for ${name}`, exact: true });
    await pressInMenu(options('Untitled project'), 'Duplicate');
    await expect(page.locator('main li h2')).toHaveCount(2);
    const names = await page.locator('main li h2').allTextContents();

    await pressInMenu(options(names[0] ?? ''), 'Rename');
    await expect(page.getByLabel('Project name')).toBeFocused();
    await page.keyboard.type('First');
    await page.keyboard.press('Enter');
    await expect(options('First')).toBeFocused();

    await pressInMenu(options('First'), 'Delete');
    await press(page.getByRole('button', { name: 'Delete project' }));
    await expect(options('First')).toHaveCount(0);
    await expect(options(names[1] ?? '')).toBeFocused();
  });

  test('in the collections', async ({ page, app, browserName }) => {
    await app.openSample();
    await press(app.feed.getByRole('button', { name: 'Collections' }));
    const dialog = page.getByRole('dialog', { name: 'Collections' });
    const field = dialog.getByPlaceholder('Collection name');
    for (const name of ['One', 'Two']) {
      await field.fill(name);
      // Not with `press`, because Firefox remembers whether a key brought the focus to a button.
      await page.keyboard.press(tabKey(browserName));
      await expect(dialog.getByRole('button', { name: 'Save collection' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(dialog.getByRole('heading', { name, exact: true })).toBeVisible();
      await expect(field).toBeFocused();
    }

    // Escape gives up the new name, and only that.
    await press(dialog.getByRole('button', { name: 'Rename One' }));
    await expect(dialog.getByRole('textbox', { name: 'Collection name' }).first()).toBeFocused();
    await page.keyboard.type('Never mind');
    await page.keyboard.press('Escape');
    await expect(dialog.getByRole('heading', { name: 'One', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Rename One' })).toBeFocused();

    await press(dialog.getByRole('button', { name: 'Delete One' }));
    await press(page.getByRole('button', { name: 'Delete collection' }));
    await expect(dialog.getByRole('heading', { name: 'One', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Delete Two' })).toBeFocused();
  });

  test('between the preview and the comparison', async ({ page, app }) => {
    await app.openSample();
    const mode = page.getByRole('navigation', { name: 'Mode' });
    await press(mode.getByRole('link', { name: 'Compare' }));
    await press(page.getByRole('button', { name: 'Blind test' }));
    await press(page.getByRole('button', { name: 'I would click this' }).nth(1));
    await expect(page.getByRole('status').first()).toContainText('Picked once');
    // Following the one that was picked would tell where it went.
    await expect(page.getByRole('button', { name: 'I would click this' }).nth(1)).toBeFocused();
    await press(page.getByRole('button', { name: 'Reveal picks' }));
    await expect(page.getByRole('button', { name: 'Test again' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'I would click this' }).first()).toBeFocused();
    await press(page.getByRole('button', { name: 'Stop' }));
    await expect(page.getByRole('button', { name: 'Blind test' })).toBeFocused();

    await press(page.getByRole('link', { name: 'Open in preview: variation B' }));
    await expect(app.stage).toBeVisible();
    await expect(page.getByRole('main')).toBeFocused();
  });
});

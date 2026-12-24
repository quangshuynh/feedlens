import type { Page } from '@playwright/test';
import { BLUE, thumbnail } from './support/images';
import { expect, test } from './support/test';

/** Anything wider than the window makes a page slide sideways, most of all on phones. */
async function expectNoSideScroll(page: Page, about: string): Promise<void> {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(extra, `${about} is wider than the window`).toBeLessThanOrEqual(0);
}

const WINDOWS = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

for (const viewport of WINDOWS) {
  test(`every page fits a window ${viewport.width} pixels wide`, async ({ page, app }) => {
    await page.setViewportSize(viewport);
    for (const path of ['home', 'guide', 'about', 'privacy']) {
      await page.goto(`#/${path}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoSideScroll(page, path);
    }
    await app.openSample();
    await expectNoSideScroll(page, 'workspace');
    await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
    const address = page.url();
    await page.goto(`${address}/compare`);
    for (const view of ['Cards', 'In feed', 'Flip', 'Sizes', 'Titles']) {
      await page.getByRole('radio', { name: view, exact: true }).click();
      await expectNoSideScroll(page, view);
    }
    await page.goto('#/projects');
    await expect(page.getByRole('link', { name: 'Open Sample project' })).toBeVisible();
    await expectNoSideScroll(page, 'projects');
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('someone can upload, write a title, switch pages and compare by touch', async ({
    page,
    app,
  }) => {
    await page.goto('');
    await page.getByRole('button', { name: 'Start creating' }).first().tap();
    const tabs = page.getByRole('navigation', { name: 'Workspace' });

    await tabs.getByRole('button', { name: 'Edit' }).tap();
    await app.addThumbnails(thumbnail('first'), thumbnail('second', BLUE));
    await expect(app.variations()).toHaveCount(2);
    await app.title.tap();
    await app.title.fill('Made on a phone');

    await tabs.getByRole('button', { name: 'Preview' }).tap();
    await expect(app.stage.locator('[data-yt-device="mobile"]')).toBeVisible();
    await expect(app.own.locator('[data-yt-title]')).toHaveText('Made on a phone');
    await app.show('Search results');
    await page.getByRole('radio', { name: 'Desktop' }).tap();
    await expect(app.stage.locator('[data-yt-device="desktop"]')).toBeVisible();
    await page.getByRole('radio', { name: 'Phone' }).tap();

    await tabs.getByRole('button', { name: 'Feed' }).tap();
    const count = await app.rows().count();
    await app.chooseFromMenu(app.rows().last().getByRole('button').last(), 'Remove');
    await expect(app.rows()).toHaveCount(count - 1);

    await tabs.getByRole('link', { name: 'Compare' }).tap();
    await expect(page.locator('main [data-yt-theme]')).toHaveCount(2);
    await page.getByRole('radio', { name: 'In feed' }).tap();
    await expect(page.getByRole('region', { name: /^Page with / })).toHaveCount(2);

    await page.getByRole('button', { name: 'Export', exact: true }).tap();
    await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible();
  });

  test('every way to a video leads to its details or its preview', async ({ page, app }) => {
    await app.openSample();
    const tabs = page.getByRole('navigation', { name: 'Workspace' });
    const back = app.details.getByRole('button', { name: 'Back to your video' });

    await tabs.getByRole('button', { name: 'Feed' }).tap();
    await app.rows().last().getByRole('button').first().tap();
    await expect(back).toBeVisible();
    // The list is still where it was.
    await tabs.getByRole('button', { name: 'Feed' }).tap();
    await expect(app.rows().last()).toBeInViewport({ ratio: 1 });

    await app.chooseFromMenu(app.feed.getByRole('button', { name: 'Add video' }), 'Blank video');
    await expect(back).toBeVisible();
    await expect(app.title).toHaveValue('Untitled video');

    await tabs.getByRole('link', { name: 'Compare' }).tap();
    await page.getByRole('link', { name: 'Open in preview: variation B' }).tap();
    await expect(app.stage).toBeVisible();
  });

  test('sizes cuts no thumbnail off that is narrower than the screen', async ({ page, app }) => {
    await app.openSample();
    const tabs = page.getByRole('navigation', { name: 'Workspace' });
    await tabs.getByRole('link', { name: 'Compare' }).tap();
    await page.getByRole('radio', { name: 'Sizes' }).tap();
    const suggested = page.locator('main section').filter({ hasText: 'Suggested videos' });
    await expect(suggested.locator('[data-yt-thumb]')).toHaveCount(3);
    const ends = await suggested
      .locator('[data-yt-thumb]')
      .evaluateAll((thumbnails) => thumbnails.map((item) => item.getBoundingClientRect().right));
    expect(Math.max(...ends)).toBeLessThanOrEqual(390);
  });

  test('the tools people need most are in view without scrolling', async ({ page, app }) => {
    await app.openSample();
    const tools = page.getByRole('group', { name: 'Preview settings' });
    for (const control of [
      tools.getByRole('button', { name: 'Home' }),
      tools.getByRole('radiogroup', { name: 'Device' }),
      tools.getByRole('radiogroup', { name: 'YouTube theme' }),
      tools.getByRole('button', { name: 'Lens' }),
    ]) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
    const width = tools.getByRole('button', { name: /^Window width/ });
    await width.scrollIntoViewIfNeeded();
    await expect(width).toBeInViewport({ ratio: 1 });
  });

  test('controls are large enough to tap', async ({ page, app }) => {
    await app.openSample();
    const tabs = page.getByRole('navigation', { name: 'Workspace' });
    for (const name of ['Edit', 'Preview', 'Feed']) {
      await tabs.getByRole('button', { name }).tap();
      const small = await page
        .locator('button:visible, a:visible, input:visible, [role="switch"]:visible')
        .evaluateAll((controls) =>
          controls
            .filter((control) => !control.closest('.yt, p'))
            .map((control) => control.closest('label') ?? control)
            .filter((target) => {
              // Taps can land around a control as well, so this asks what is under the finger.
              target.scrollIntoView({ block: 'center' });
              const { left, top, width, height } = target.getBoundingClientRect();
              const [x, y] = [left + width / 2, top + height / 2];
              return [
                [x - 11, y],
                [x + 11, y],
                [x, y - 11],
                [x, y + 11],
              ].some(([left = 0, top = 0]) => {
                const hit = document.elementFromPoint(left, top);
                return hit !== null && !target.contains(hit);
              });
            })
            .map((target) => target.outerHTML.slice(0, 120)),
        );
      // WCAG 2.2 asks for 24 pixels.
      expect.soft(small, name).toEqual([]);
    }
  });
});

for (const [about, viewport] of [
  ['a phone held sideways', { width: 844, height: 390 }],
  ['a laptop zoomed to 200%', { width: 683, height: 325 }],
] as const) {
  test(`the preview keeps a useful height on ${about}`, async ({ page, app }) => {
    await page.setViewportSize(viewport);
    await app.openSample();
    const expectUsefulStage = async () => {
      await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
      const { height = 0 } = (await app.stage.boundingBox()) ?? {};
      expect(height).toBeGreaterThan(200);
    };
    // It starts at the top, with the tools.
    await expect(page.getByRole('radio', { name: 'Phone' })).toBeInViewport({ ratio: 1 });
    await expectUsefulStage();
    // Whatever does not fit is still within reach.
    await app.variations('B').scrollIntoViewIfNeeded();
    await expect(app.variations('B')).toBeInViewport({ ratio: 1 });

    if (viewport.width < 760) {
      await page
        .getByRole('navigation', { name: 'Workspace' })
        .getByRole('button', { name: 'Edit' })
        .click();
    }
    const field = app.details.getByLabel('Uploaded', { exact: true });
    await field.scrollIntoViewIfNeeded();
    await expect(field).toBeInViewport({ ratio: 1 });

    await page.getByRole('link', { name: 'Compare' }).click();
    await page.getByRole('radio', { name: 'Flip' }).click();
    await expectUsefulStage();
    const next = page.getByRole('button', { name: 'Next' });
    await next.scrollIntoViewIfNeeded();
    await expect(next).toBeInViewport({ ratio: 1 });
  });
}

test('on an upright tablet the details lie below a preview of full width', async ({
  page,
  app,
}) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await app.openSample();
  const stage = await app.stage.boundingBox();
  const details = await app.details.boundingBox();
  expect(stage?.width).toBeGreaterThan(740);
  expect(details?.width).toBeGreaterThan(740);
  expect(details?.y).toBeGreaterThanOrEqual((stage?.y ?? 0) + (stage?.height ?? 0));
  await expect(app.title).toBeInViewport();

  await page.getByRole('button', { name: 'Details' }).click();
  await expect(app.details).toHaveCount(0);
  const taller = await app.stage.boundingBox();
  expect(taller?.height).toBeGreaterThan((stage?.height ?? 0) + 200);
});

test('on a tablet the feed list opens over the preview', async ({ page, app }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await app.openSample();
  await expect(app.feed).toHaveCount(0);
  const opener = page.getByRole('button', { name: 'Feed list' });
  await opener.click();
  await expect(app.feed).toBeVisible();
  // A tap beside it closes it.
  await page.mouse.click(700, 400);
  await expect(app.feed).toHaveCount(0);

  // The keyboard goes with it, there and back.
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Feed list' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(app.feed).toHaveCount(0);
  await expect(opener).toBeFocused();

  // Changing a video closes it as well, because its details are beside it.
  await opener.click();
  await app.rows().first().getByRole('button').first().click();
  await expect(app.feed).toHaveCount(0);
  await expect(app.details.getByRole('button', { name: 'Back to your video' })).toBeVisible();
});

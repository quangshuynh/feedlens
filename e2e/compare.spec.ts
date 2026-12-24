import type { Locator, Page } from '@playwright/test';
import { inspectImage, png, thumbnail } from './support/images';
import { expect, test } from './support/test';

const openLab = (page: Page) =>
  page.getByRole('navigation', { name: 'Mode' }).getByRole('link', { name: 'Compare' }).click();

const view = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: 'View' }).getByRole('radio', { name, exact: true }).click();

test('one variation is not enough, and the page helps to add another', async ({ page, app }) => {
  await app.startProject();
  await openLab(page);
  await expect(
    page.getByRole('heading', { name: 'Add a second variation to compare' }),
  ).toBeVisible();
  await page.getByLabel('Add thumbnails to compare').setInputFiles(thumbnail('one'));
  await page.getByRole('button', { name: 'Duplicate A' }).click();
  await expect(page.getByRole('heading', { name: 'B', exact: true })).toBeVisible();
});

test('variations that share a thumbnail are compared once, and a note says so', async ({
  page,
  app,
}) => {
  await app.startProject();
  await app.addThumbnails(thumbnail('one'));
  await app.chooseFromMenu(
    app.strip.getByRole('button', { name: 'Options for variation A' }),
    'Duplicate',
  );
  await openLab(page);
  const settings = page.getByRole('group', { name: 'Comparison settings' });
  await expect(page.locator('main [data-yt-theme]')).toHaveCount(2);
  await app.chooseFromMenu(settings.getByRole('button', { name: 'Variations' }), 'Thumbnails');
  await expect(page.locator('main [data-yt-theme]')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'A, B' })).toBeVisible();
  await expect(page.locator('main')).toContainText('All variations use the same thumbnail.');

  // The same goes for an image of the comparison.
  const dialog = await app.openExport('Video card');
  await expect(dialog.getByText(/ pixels$/)).toBeVisible();
  await dialog.getByRole('radio', { name: /^Side by side/ }).click();
  await expect(dialog.getByRole('heading', { name: 'There is nothing to compare' })).toBeVisible();
  await expect(dialog).toContainText('All variations use the same thumbnail.');
  await expect(dialog.getByText(/ pixels$/)).toBeHidden();
  await expect(dialog.getByRole('button', { name: 'Copy image' })).toBeDisabled();
  await expect(dialog.getByRole('button', { name: 'Download PNG' })).toBeDisabled();
});

test.describe('with three variations', () => {
  test.beforeEach(async ({ page, app }) => {
    await app.openSample();
    await openLab(page);
  });

  test('cards show each one under the same conditions', async ({ page }) => {
    const cards = page.locator('main [data-yt-theme]');
    await expect(cards).toHaveCount(3);
    const sizes = await cards
      .locator('[data-yt-thumb]')
      .evaluateAll((pictures) => pictures.map((picture) => getComputedStyle(picture).width));
    expect(new Set(sizes).size).toBe(1);

    await page.getByRole('radio', { name: 'Dark YouTube theme' }).click();
    for (const card of await cards.all()) {
      await expect(card).toHaveAttribute('data-yt-theme', 'dark');
    }
    await page.getByRole('link', { name: 'Open in preview: variation B' }).click();
    await expect(page.getByRole('heading', { name: 'Variation B' })).toBeVisible();
  });

  test('cards give the title as much room as its page does', async ({ page, app }) => {
    const surfaces = [
      'Home',
      'Search results',
      'Suggested videos',
      'Channel videos',
      'Subscriptions',
    ] as const;
    const room = (title: Locator) => title.evaluate((element) => element.clientWidth);
    const preview = page.getByRole('navigation', { name: 'Mode' }).getByRole('link').first();
    const settings = page.getByRole('group', { name: 'Comparison settings' });
    const surfaceMenu = settings.getByRole('button', {
      name: new RegExp(`^(${surfaces.join('|')})$`),
    });

    for (const device of ['Desktop', 'Phone']) {
      await preview.click();
      await page.getByRole('radio', { name: device }).click();
      const onPages: number[] = [];
      for (const surface of surfaces) {
        await app.show(surface);
        onPages.push(await room(app.own.locator('[data-yt-title]')));
      }
      await openLab(page);
      const onCards: number[] = [];
      for (const surface of surfaces) {
        await app.chooseFromMenu(surfaceMenu, surface);
        onCards.push(await room(page.locator('main [data-yt-theme] [data-yt-title]').first()));
      }
      expect(onCards, device).toEqual(onPages);
    }
  });

  test('feeds differ only in your video', async ({ page }) => {
    await view(page, 'In feed');
    const pages = page.getByRole('region', { name: /^Page with / });
    await expect(pages).toHaveCount(3);
    const others = await pages.evaluateAll((regions) =>
      regions.map((region) =>
        [
          ...region.querySelectorAll('[data-feed-id]:not([data-feed-id="own"]) [data-yt-title]'),
        ].map((title) => title.textContent),
      ),
    );
    expect(others[0]?.length).toBeGreaterThan(6);
    expect(others[1]).toEqual(others[0]);
    expect(others[2]).toEqual(others[0]);
    const mine = await pages.locator('[data-feed-id="own"] [data-yt-title]').allTextContents();
    expect(new Set(mine).size).toBe(3);
  });

  test('pages side by side scroll together', async ({ page }) => {
    await view(page, 'In feed');
    const pages = page.getByRole('region', { name: /^Page with / });
    await pages.first().evaluate((region) => region.scrollTo(0, 160));
    await expect.poll(() => pages.nth(1).evaluate((region) => region.scrollTop)).toBe(160);
    await expect.poll(() => pages.nth(2).evaluate((region) => region.scrollTop)).toBe(160);
  });

  test('flip swaps versions in one spot, by hand or by itself', async ({ page, app }) => {
    await view(page, 'Flip');
    const title = app.own.locator('[data-yt-title]');
    const first = await title.innerText();
    const place = await app.own.boundingBox();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(title).not.toHaveText(first);
    expect((await app.own.boundingBox())?.x).toBe(place?.x);
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(title).toHaveText(first);

    await page.getByRole('radio', { name: '0.5 s' }).click();
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(title).not.toHaveText(first);
    await expect(title).toHaveText(first);
    await page.getByRole('button', { name: 'Pause' }).click();
  });

  test('flip and the number keys always mean the same variation', async ({ page, app }) => {
    await view(page, 'Flip');
    const title = app.own.locator('[data-yt-title]');
    const first = await title.innerText();
    const shown = page.locator('[aria-current="true"]').filter({ hasText: /^[A-C]$/ });
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(shown).toHaveText('B');
    await page.keyboard.press('1');
    await expect(shown).toHaveText('A');
    await expect(title).toHaveText(first);

    // What was looked at last is also what the preview shows.
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(shown).toHaveText('C');
    await page
      .getByRole('navigation', { name: 'Mode' })
      .getByRole('link', { name: 'Preview' })
      .click();
    await expect(page.getByRole('heading', { name: 'Variation C' })).toBeVisible();
  });

  test('sizes show thumbnails from small to large, and any size between', async ({ page }) => {
    // At this width, the home page shows thumbnails larger than a phone does.
    await page.getByRole('button', { name: 'Window width, 1440 px' }).click();
    await page.getByLabel('Custom width').fill('1920');
    await page.keyboard.press('Escape');
    await view(page, 'Sizes');
    const widths = (await page.getByText(/^\d+ px wide$/).allInnerTexts()).map(parseFloat);
    expect(widths).toHaveLength(5);
    expect(widths).toEqual(widths.toSorted((a, b) => a - b));
    const row = page.locator('section').filter({ hasText: 'Any size' });
    const width = () =>
      row
        .locator('[data-yt-thumb]')
        .first()
        .evaluate((picture) => Math.round(picture.getBoundingClientRect().width));
    expect(await width()).toBe(96);
    await page.getByRole('slider', { name: 'Width' }).focus();
    await page.keyboard.press('Home');
    expect(await width()).toBe(40);
    await page.keyboard.press('End');
    expect(await width()).toBe(320);
    await expect(page.getByRole('heading', { name: 'Search results' })).toBeVisible();
    await expect(page.getByText('500 px wide')).toBeVisible();
  });

  test('titles list where every page cuts them off', async ({ page }) => {
    await view(page, 'Titles');
    await expect(page.locator('main li').filter({ hasText: 'Phone feeds' }).first()).toBeVisible();
    await expect(page.locator('main h2')).toHaveCount(3);
  });

  test('titles and thumbnails can be judged on their own', async ({ page }) => {
    const card = page.locator('main [data-yt-theme]').first();
    await page.getByRole('button', { name: 'Hide titles to judge thumbnails' }).click();
    await expect(card.locator('[data-yt-title]')).toBeHidden();
    await expect(card.locator('[data-yt-thumb] img')).toBeVisible();
    await page.getByRole('button', { name: 'Hide thumbnails to judge titles' }).click();
    await expect(card.locator('[data-yt-thumb] img')).toHaveCount(0);
    await expect(card.locator('[data-yt-title]')).toBeVisible();
    await page.getByRole('button', { name: 'Hide thumbnails to judge titles' }).click();
    await expect(card.locator('[data-yt-thumb] img')).toBeVisible();
  });

  test('thumbnails, titles and every mix of them can be compared', async ({ page, app }) => {
    const settings = page.getByRole('group', { name: 'Comparison settings' });
    const cards = page.locator('main [data-yt-theme]');
    const titles = () => cards.locator('[data-yt-title]').allTextContents();

    await app.chooseFromMenu(settings.getByRole('button', { name: 'Variations' }), 'Thumbnails');
    await expect.poll(async () => new Set(await titles()).size).toBe(1);

    await app.chooseFromMenu(settings.getByRole('button', { name: /^Thumbnails/ }), 'Titles');
    await expect.poll(async () => new Set(await titles()).size).toBe(3);
    const pictures = await cards
      .locator('[data-yt-thumb] img')
      .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).src));
    expect(new Set(pictures).size).toBe(1);

    await app.chooseFromMenu(
      settings.getByRole('button', { name: /^Titles/ }),
      'Every combination',
    );
    await expect(cards).toHaveCount(9);
    await page
      .getByRole('button', { name: /^Keep as variation: / })
      .nth(1)
      .click();
    await expect(app.notices).toContainText('Kept as variation D.');
  });

  test('a blind test hides names, mixes the order and then shows the picks', async ({ page }) => {
    await page.getByRole('button', { name: 'Blind test' }).click();
    await expect(page.getByText('Which one would you click?')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reveal picks' })).toBeDisabled();

    const title = page.locator('main [data-yt-title]');
    const favorite = await title.first().innerText();
    const orders = new Set<string>();
    for (let round = 0; round < 6; round += 1) {
      const titles = await title.allInnerTexts();
      orders.add(titles.join('|'));
      await page
        .getByRole('button', { name: 'I would click this' })
        .nth(titles.indexOf(favorite))
        .click();
      await expect(page.getByRole('status').first()).toContainText('Picked');
    }
    expect(orders.size).toBeGreaterThan(1);

    await page.getByRole('button', { name: 'Reveal picks' }).click();
    await expect(page.getByText('6 of 6')).toHaveCount(1);
    await expect(page.getByText('They do not predict what viewers will do.')).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByRole('heading', { name: 'A', exact: true })).toBeVisible();
  });

  test('a blind test gives no names away and survives a look at the preview', async ({ page }) => {
    await view(page, 'In feed');
    await page.getByRole('button', { name: 'Blind test' }).click();
    const pages = page.getByRole('region', { name: /^Page with / });
    await expect(pages).toHaveCount(3);
    const names = await pages.evaluateAll((regions) =>
      regions.map((region) => region.getAttribute('aria-label')),
    );
    expect(names).toEqual(['Page with 1', 'Page with 2', 'Page with 3']);
    await page.getByRole('button', { name: 'I would click this' }).first().click();
    await expect(page.getByText('Picked once.')).toBeVisible();

    const mode = page.getByRole('navigation', { name: 'Mode' });
    await mode.getByRole('link', { name: 'Preview' }).click();
    await expect(page.getByRole('region', { name: 'Details' })).toBeVisible();
    await mode.getByRole('link', { name: 'Compare' }).click();
    await expect(page.getByText('Picked once.')).toBeVisible();
    await page.getByRole('button', { name: 'Reveal picks' }).click();
    await expect(page.getByText('1 of 1')).toHaveCount(1);
  });
});

test.describe('inspection lenses', () => {
  test.beforeEach(({ app }) => app.openSample());

  test('grayscale removes every color from the page, and can be removed again', async ({
    page,
    app,
  }) => {
    // The amber marker is drawn above the page and keeps its color.
    await page.getByRole('button', { name: 'Mark your video' }).click();
    const saturation = async () => {
      const buffer = await app.stage.locator('[data-yt-thumb]').nth(1).screenshot();
      return (await inspectImage(page, { buffer, mimeType: 'image/png' })).saturation;
    };
    await expect.poll(saturation).toBeGreaterThan(60);

    await page.getByRole('button', { name: 'Lens', exact: true }).click();
    await page.getByRole('radio', { name: /^Grayscale/ }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Lens: Grayscale' })).toBeVisible();
    await expect.poll(saturation).toBeLessThan(6);

    await page.getByRole('button', { name: 'Remove lens' }).click();
    await expect.poll(saturation).toBeGreaterThan(60);
  });

  test('every lens changes the picture and none changes the project', async ({ page, app }) => {
    const picture = app.own.locator('[data-yt-thumb]');
    const seen = new Set<string>();
    const expectNewLook = async (name: string) => {
      const look = async () => (await picture.screenshot()).toString('base64');
      await expect.poll(async () => seen.has(await look()), name).toBe(false);
      seen.add(await look());
    };
    await expect(picture.locator('img')).toBeVisible();
    await expectNewLook('without a lens');

    await page.getByRole('button', { name: 'Lens', exact: true }).click();
    const lenses = page.getByRole('radiogroup', { name: 'Lens' });
    for (const name of [
      'Grayscale',
      'Five tones',
      'Two tones',
      'Protanopia',
      'Deuteranopia',
      'Tritanopia',
    ]) {
      await lenses.getByRole('radio', { name: new RegExp(`^${name}`) }).click();
      await expectNewLook(name);
    }
    await page.getByRole('slider', { name: 'Blur' }).focus();
    for (let step = 0; step < 6; step += 1) await page.keyboard.press('ArrowRight');
    await expectNewLook('Blur');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
  });

  test('contrast is measured between two points that keys can move', async ({ page, app }) => {
    // Left half white, right half black: the largest contrast there is.
    const halves = png('halves.png', [1280, 720], (x) => (x < 640 ? [255, 255, 255] : [0, 0, 0]));
    await app.details.getByLabel('Replace thumbnail file').setInputFiles(halves);
    await expect(app.details.getByText('halves.png')).toBeVisible();
    await app.details.getByRole('button', { name: 'Measure contrast' }).click();
    const dialog = page.getByRole('dialog', { name: 'Contrast between two spots' });
    await expect(dialog.getByText('21.0 to 1')).toBeVisible();

    const second = dialog.getByRole('button', { name: /^Point 2, #000000/ });
    await second.focus();
    for (let step = 0; step < 5; step += 1) await page.keyboard.press('Shift+ArrowLeft');
    await expect(dialog.getByText('1.0 to 1')).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: /^Point 2, #FFFFFF, 20% across/ }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });
});

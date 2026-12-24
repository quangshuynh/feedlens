import type { SurfaceName } from './support/feedlens';
import { thumbnail } from './support/images';
import { expect, test } from './support/test';

const SURFACES: readonly SurfaceName[] = [
  'Home',
  'Search results',
  'Suggested videos',
  'Channel videos',
  'Subscriptions',
];

/**
 * Sizes measured on youtube.com on 8 and 22 December 2026, listed in docs/YOUTUBE_LAYOUT.md.
 * Desktop windows include a 15 pixel scrollbar.
 */
const DESKTOP = {
  Home: { thumbnail: 368.3, title: ['16px', '22px', '500'], lines: 2 },
  'Search results': { thumbnail: 500, title: ['18px', '26px', '400'], lines: 2 },
  'Suggested videos': { thumbnail: 242.3, title: ['14px', '20px', '500'], lines: 3 },
  'Channel videos': { thumbnail: 347.3, title: ['16px', '22px', '500'], lines: 2 },
  Subscriptions: { thumbnail: 368.3, title: ['16px', '22px', '500'], lines: 2 },
} as const;

const PHONE = {
  Home: { thumbnail: 390, title: ['14px', '17.5px', '400'], lines: 2 },
  'Search results': { thumbnail: 390, title: ['14px', '17.5px', '400'], lines: 2 },
  'Suggested videos': { thumbnail: 390, title: ['14px', '17.5px', '400'], lines: 2 },
  'Channel videos': { thumbnail: 160, title: ['14px', '17.5px', '400'], lines: 3 },
  Subscriptions: { thumbnail: 390, title: ['14px', '17.5px', '400'], lines: 2 },
} as const;

const LONG_TITLE =
  'What happens when you leave one camera lens on a windowsill for an entire year and film it';

for (const [device, sizes] of [
  ['desktop', DESKTOP],
  ['mobile', PHONE],
] as const) {
  test(`the ${device} pages match the measurements in both themes`, async ({ page, app }) => {
    await app.startProject();
    await app.addThumbnails(thumbnail('mine'));
    await app.title.fill(LONG_TITLE);
    const wanted = device === 'desktop' ? 'Desktop' : 'Phone';
    await page.getByRole('radio', { name: wanted }).click();

    for (const theme of ['Light', 'Dark'] as const) {
      await page.getByRole('radio', { name: `${theme} YouTube theme` }).click();
      await app.stage.focus();
      for (const [index, surface] of SURFACES.entries()) {
        await page.keyboard.press(`Shift+Digit${index + 1}`);
        await expect(app.stage).toHaveAccessibleName(`Simulated YouTube page: ${surface}`);
        const root = app.stage.locator('[data-yt-theme]');
        await expect(root).toHaveAttribute('data-yt-theme', theme.toLowerCase());
        await expect(root).toHaveAttribute('data-yt-device', device);
        await expect(root).toHaveCSS(
          'background-color',
          theme === 'Light' ? 'rgb(255, 255, 255)' : 'rgb(15, 15, 15)',
        );

        const expected = sizes[surface];
        const found = await app.own.evaluate((card) => {
          const picture = card.querySelector('[data-yt-thumb]') as HTMLElement;
          const title = card.querySelector('[data-yt-title]') as HTMLElement;
          const type = getComputedStyle(title);
          return {
            width: parseFloat(getComputedStyle(picture).width),
            height: parseFloat(getComputedStyle(picture).height),
            title: [type.fontSize, type.lineHeight, type.fontWeight],
            family: type.fontFamily,
            lines: Math.round(title.clientHeight / parseFloat(type.lineHeight)),
          };
        });
        expect.soft(found.width, `${surface} width`).toBeCloseTo(expected.thumbnail, 0);
        expect.soft(found.width / found.height, `${surface} shape`).toBeCloseTo(16 / 9, 2);
        expect.soft(found.title, `${surface} type`).toEqual([...expected.title]);
        expect.soft(found.lines, `${surface} lines`).toBeLessThanOrEqual(expected.lines);
        expect.soft(found.family).toMatch(/^"?Roboto/);
        // The marker follows the video to wherever the page puts it.
        const marker = await page.locator('[data-own-marker]').boundingBox();
        const card = await app.own.boundingBox();
        expect.soft(marker?.x, `${surface} marker`).toBeCloseTo(card?.x ?? 0, 0);
        expect.soft(marker?.y, `${surface} marker`).toBeCloseTo(card?.y ?? 0, 0);
      }
    }
  });
}

test('the desktop page rearranges itself at the widths YouTube uses', async ({ page, app }) => {
  await app.startProject();
  const columns = () =>
    app.stage.locator('[data-feed-id]').evaluateAll((cards) => {
      const top = cards[0]?.getBoundingClientRect().top;
      return cards.filter((card) => card.getBoundingClientRect().top === top).length;
    });
  const setWidth = async (width: number) => {
    await page.getByRole('button', { name: /^Window width/ }).click();
    const field = page.getByLabel('Custom width');
    await field.fill(String(width));
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: `Window width, ${width} px` })).toBeVisible();
  };
  // Measured on the live site: window width, columns, and whether the wide menu shows.
  for (const [width, count, wideGuide] of [
    [900, 2, false],
    [1100, 3, false],
    [1312, 3, false],
    [1313, 3, true],
    [1920, 3, true],
    [1936, 4, true],
  ] as const) {
    await setWidth(width);
    expect.soft(await columns(), `columns at ${width}`).toBe(count);
    // Only the wide menu lists the viewer's own pages, such as Watch later.
    await expect
      .soft(app.stage.getByText('Watch later', { exact: true }))
      .toBeVisible({ visible: wideGuide });
  }
});

/**
 * Read from youtube.com on 22 December 2026. Only the cards on desktop pages give a title its own
 * direction. Lines start on the left everywhere, and a name never changes places with its neighbors.
 */
test('titles and names in Hebrew are placed as on YouTube', async ({ page, app }) => {
  await app.startProject();
  await app.title.fill('איך שיפצתי עדשה ישנה ב-12 דולר?');
  await app.details.getByLabel('Name').fill('המדף השני 7');
  for (const device of ['Desktop', 'Phone']) {
    await page.getByRole('radio', { name: device }).click();
    for (const surface of SURFACES) {
      await app.show(surface);
      const placed = await app.own.locator('[data-yt-title]').evaluate((element) => {
        const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text;
        const range = document.createRange();
        range.selectNodeContents(text);
        const start = range.getBoundingClientRect().left - element.getBoundingClientRect().left;
        const { direction } = getComputedStyle(text.parentElement as Element);
        return { start: Math.round(start), direction };
      });
      const card = device === 'Desktop' && surface !== 'Search results';
      const direction = card ? 'rtl' : 'ltr';
      expect.soft(placed, `${device}, ${surface}`).toEqual({ start: 0, direction });
    }
  }

  // On phones, the name shares a line with the views and the age.
  await app.show('Home');
  const { name, rest } = await app.own.getByText('views').evaluate((line) => {
    const range = document.createRange();
    const place = (text: string) => {
      const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      for (
        let node = texts.nextNode() as Text | null;
        node;
        node = texts.nextNode() as Text | null
      ) {
        const at = node.data.indexOf(text);
        if (at < 0) continue;
        range.setStart(node, at);
        range.setEnd(node, at + text.length);
        return range.getBoundingClientRect();
      }
      throw new Error(`“${text}” is not on this line.`);
    };
    return { name: place('המדף השני 7'), rest: place('views') };
  });
  expect(name.right).toBeLessThan(rest.left);
  expect(rest.left - name.right).toBeLessThan(60);
});

test('the channel page copes with one subscriber and a name without spaces', async ({
  page,
  app,
}) => {
  await app.startProject();
  const name = 'Restoringoldlensesandothercuriousglassobjects'.repeat(2);
  await app.details.getByLabel('Name').fill(name);
  await app.details.getByLabel('Subscribers').fill('1');
  await app.show('Channel videos');
  for (const device of ['Desktop', 'Phone']) {
    await page.getByRole('radio', { name: device }).click();
    const simulated = app.stage.locator('[data-yt-theme]');
    const beyond = await simulated.evaluate((root, wanted) => {
      const { right } = root.getBoundingClientRect();
      const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const found: string[] = [];
      for (let node = texts.nextNode(); node; node = texts.nextNode()) {
        if (!node.textContent?.toLowerCase().includes(wanted.toLowerCase())) continue;
        range.selectNodeContents(node);
        const box = node.parentElement?.closest('[class*="barTitle"]')?.getBoundingClientRect();
        if ((box ?? range.getBoundingClientRect()).right > right + 1) found.push(node.textContent);
      }
      return found;
    }, name);
    expect(beyond, device).toEqual([]);
  }
  await expect(app.stage.getByText('1 subscriber •')).toBeVisible();
});

test('views and age are never torn apart on the channel page of a phone', async ({ page, app }) => {
  await app.startProject();
  await page.getByRole('radio', { name: 'Phone' }).click();
  await app.show('Channel videos');
  await app.details.getByLabel('Uploaded', { exact: true }).fill('4');
  await app.details.getByLabel('Uploaded, unit').selectOption('month');

  /** Where each line of a text begins, in pixels of the simulated page. */
  const linesOf = (text: string) =>
    app.own.evaluate((row, wanted) => {
      const { top, height } = row.getBoundingClientRect();
      const scale = height / (row as HTMLElement).offsetHeight;
      const texts = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node = texts.nextNode(); node; node = texts.nextNode()) {
        if (node.textContent !== wanted) continue;
        range.selectNodeContents(node);
        return [...range.getClientRects()].map((line) => (line.top - top) / scale);
      }
      return [];
    }, text);

  // On YouTube, "4 months ago" fits next to "10M views", but not next to "2.8M views".
  const views = app.details.getByLabel('Views');
  await views.fill('10M');
  await expect(app.own.getByText('10M views')).toBeVisible();
  expect(await linesOf('4 months ago')).toEqual(await linesOf('10M views'));

  await views.fill('2.8M');
  await expect(app.own.getByText('2.8M views')).toBeVisible();
  const [first = NaN] = await linesOf('2.8M views');
  const age = await linesOf('4 months ago');
  expect(age).toHaveLength(1);
  // Measured in Chromium. Other browsers round the height of letters and get up to a pixel less.
  expect(Math.abs((age[0] ?? NaN) - first - 19)).toBeLessThan(1.5);
});

test('width presets and custom widths stay within what makes sense', async ({ page, app }) => {
  await app.startProject();
  await page.getByRole('button', { name: /^Window width/ }).click();
  await page.getByRole('button', { name: /^Full HD monitor/ }).click();
  const field = page.getByLabel('Custom width');
  await expect(field).toHaveValue('1920');
  await field.fill('50');
  await field.blur();
  await expect(field).toHaveValue('1920');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Window width, 1920 px' })).toBeVisible();
});

test('switching pages, devices and themes never loses work', async ({ page, app }) => {
  await app.startProject();
  await app.addThumbnails(thumbnail('keeper'));
  await app.title.fill('Still here');
  await app.stage.focus();
  for (const key of ['Shift+Digit3', 'd', 't', 'Shift+Digit4', 'd', 'Shift+Digit1']) {
    await page.keyboard.press(key);
    await expect(app.own.locator('[data-yt-title]')).toHaveText('Still here');
    await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
  }
  await expect(app.details.getByText('keeper.png')).toBeVisible();
});

test('FeedLens and the simulated page have separate themes', async ({ page, app }) => {
  await app.startProject();
  const root = page.locator('html');
  const simulated = app.stage.locator('[data-yt-theme]');
  const pageTheme = await simulated.getAttribute('data-yt-theme');

  for (const theme of ['Light', 'Dark'] as const) {
    await app.chooseFromMenu(page.getByRole('button', { name: 'FeedLens theme' }), theme);
    await expect(root).toHaveAttribute('data-theme', theme.toLowerCase());
    await expect(simulated).toHaveAttribute('data-yt-theme', pageTheme ?? '');
  }
  await app.stage.focus();
  await page.keyboard.press('t');
  await expect(simulated).not.toHaveAttribute('data-yt-theme', pageTheme ?? '');
  await expect(root).toHaveAttribute('data-theme', 'dark');
});

test('the caption says where the video sits and that the page is simulated', async ({
  page,
  app,
}) => {
  await app.startProject();
  await expect(
    page.getByText(/^Your video is 2nd of \d+, visible without scrolling\.$/),
  ).toBeVisible();
  await expect(page.getByText(/^Simulated\. YouTube varies by account, device/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Limitations' })).toHaveAttribute('href', '#/about');

  const before = await app.titlesInFeed();
  await page.getByRole('button', { name: 'Try another position' }).click();
  await expect(page.getByText(/^Your video is 2nd of/)).toHaveCount(0);
  expect((await app.titlesInFeed()).toSorted()).toEqual(before.toSorted());
});

test('zoom changes the size on screen and nothing else', async ({ page, app }) => {
  await app.startProject();
  const thumb = app.own.locator('[data-yt-thumb]');
  const fitted = (await thumb.boundingBox())?.width ?? 0;
  await app.chooseFromMenu(page.getByRole('button', { name: /^Zoom/ }), '100%');
  await expect.poll(async () => (await thumb.boundingBox())?.width).toBeCloseTo(368.3, 0);
  expect(fitted).toBeLessThan(368);
  await app.chooseFromMenu(page.getByRole('button', { name: /^Zoom/ }), 'Fit to window');
  await expect.poll(async () => (await thumb.boundingBox())?.width).toBeCloseTo(fitted, 0);
});

import { drag, dropFiles, pasteInto } from './support/feedlens';
import { BLUE, fixture, thumbnail } from './support/images';
import { expect, test } from './support/test';

test.describe('the videos around yours', () => {
  test.beforeEach(({ app }) => app.startProject());

  test('can be removed and brought back', async ({ app }) => {
    const count = await app.rows().count();
    const first = app.rows().first();
    const title = (await first.getByRole('button').first().innerText()).split('\n')[1] ?? '';
    await app.chooseFromMenu(
      app.feed.getByRole('button', { name: `Options for ${title}` }),
      'Remove',
    );
    await expect(app.rows()).toHaveCount(count - 1);
    expect(await app.titlesInFeed()).not.toContain(title);

    await app.notices.getByRole('button', { name: 'Undo' }).click();
    await expect(app.rows()).toHaveCount(count);
    expect((await app.titlesInFeed())[0]).toBe(title);
  });

  test('can be reordered by menu, keyboard and mouse', async ({ page, app }) => {
    const [first, , third] = await app.titlesInFeed();
    await app.chooseFromMenu(
      app.feed.getByRole('button', { name: `Options for ${first}` }),
      'Move down',
    );
    await expect.poll(async () => (await app.titlesInFeed())[1]).toBe(first);

    await app.rows().filter({ hasText: first }).getByRole('button').first().focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect.poll(async () => (await app.titlesInFeed())[0]).toBe(first);

    await drag(app.rows().nth(0), app.rows().nth(2));
    await expect.poll(async () => (await app.titlesInFeed())[2]).toBe(first);
    expect((await app.titlesInFeed())[1]).toBe(third);
  });

  test('can be shuffled while yours keeps its place', async ({ app }) => {
    await app.title.fill('Mine');
    const before = await app.titlesInFeed();
    await app.feed.getByRole('button', { name: 'Shuffle the other videos' }).click();
    await expect.poll(() => app.titlesInFeed()).not.toEqual(before);
    const after = await app.titlesInFeed();
    expect(after.indexOf('Mine')).toBe(before.indexOf('Mine'));
    expect(after.toSorted()).toEqual(before.toSorted());
  });

  test('can come from images, by choosing or dropping them', async ({ page, app }) => {
    const count = await app.rows().count();
    await page.getByTestId('surrounding-images').setInputFiles(thumbnail('A rival video'));
    await expect(app.rows()).toHaveCount(count + 1);
    await expect(app.details.getByRole('heading', { name: 'Competing video' })).toBeVisible();
    await expect(app.title).toHaveValue('A rival video');

    await dropFiles(page, 'section[aria-label="Feed"]', [thumbnail('Another rival', BLUE)]);
    await expect(app.rows()).toHaveCount(count + 2);
    await expect(app.variations()).toHaveCount(1);
  });

  test('can be written by hand and edited', async ({ page, app }) => {
    await app.chooseFromMenu(app.feed.getByRole('button', { name: 'Add video' }), 'Blank video');
    await app.title.fill('Someone else covers the same topic');
    await app.details.getByLabel('Views').fill('48K');
    await app.details.getByLabel('Name').fill('Other Channel');
    await app.details.getByRole('switch', { name: 'Verified channel' }).click();
    const card = app.stage
      .locator('[data-feed-id]')
      .filter({ hasText: 'Someone else covers the same topic' });
    await expect(card).toContainText('48K');
    await expect(card).toContainText('Other Channel');

    await app.details.getByRole('button', { name: 'Remove from feed' }).click();
    await expect(card).toHaveCount(0);
    await expect(app.details.getByRole('heading', { name: 'Variation A' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo remove video' })).toBeVisible();
  });

  test('clicking a video on the page opens its details', async ({ app }) => {
    const [title = ''] = await app.titlesInFeed();
    await app.stage.locator('[data-feed-id]').first().click();
    await expect(app.title).toHaveValue(title);
    await app.details.getByRole('button', { name: 'Back to your video' }).click();
    await expect(app.details.getByRole('heading', { name: 'Variation A' })).toBeVisible();
  });

  test('the channel page has its own list of earlier uploads', async ({ app }) => {
    await app.title.fill('Mine');
    const feed = await app.titlesInFeed();
    await app.show('Channel videos');
    await expect(app.feed.getByRole('heading', { name: 'Channel uploads' })).toBeVisible();
    const uploads = await app.titlesInFeed();
    expect(uploads.length).toBeGreaterThan(4);
    expect(uploads.filter((title) => feed.includes(title))).toEqual(['Mine']);
  });
});

test.describe('collections', () => {
  const TOPICS = [
    'General',
    'Automotive',
    'Technology',
    'Gaming',
    'Education',
    'Finance',
    'Documentary',
    'Lifestyle',
    'Video essays',
    'Entertainment',
  ];

  test('there is a sample set for each topic, and using one can be undone', async ({
    page,
    app,
  }) => {
    test.slow();
    await app.startProject();
    const before = await app.titlesInFeed();
    for (const topic of TOPICS) {
      await app.feed.getByRole('button', { name: 'Collections' }).click();
      await page.getByRole('button', { name: `Use this set: ${topic}`, exact: true }).click();
      await expect(app.notices).toContainText(`Loaded “${topic}”.`);
      await expect(app.stage.locator('[data-yt-thumb] img').nth(3)).toBeVisible();
      expect((await app.titlesInFeed()).length).toBeGreaterThan(6);
    }
    for (let step = 0; step < TOPICS.length; step += 1) {
      await page.keyboard.press('ControlOrMeta+z');
    }
    expect(await app.titlesInFeed()).toEqual(before);
  });

  test('your own set can be saved, reused in another project, renamed and deleted', async ({
    page,
    app,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Collections' });
    const openDialog = () => app.feed.getByRole('button', { name: 'Collections' }).click();

    await app.startProject();
    await page.getByTestId('surrounding-images').setInputFiles(thumbnail('My main competitor'));
    await openDialog();
    await dialog.getByPlaceholder('Collection name').fill('My niche');
    await dialog.getByRole('button', { name: 'Save collection' }).click();
    await expect(app.notices).toContainText('Saved “My niche”.');
    await expect(dialog.getByRole('heading', { name: 'My niche' })).toBeVisible();

    await app.startProject();
    expect(await app.titlesInFeed()).not.toContain('My main competitor');
    await openDialog();
    await dialog.getByRole('button', { name: 'Use this set: My niche' }).click();
    await expect.poll(() => app.titlesInFeed()).toContain('My main competitor');

    await openDialog();
    await dialog.getByRole('button', { name: 'Rename My niche' }).click();
    await dialog.getByLabel('Collection name').first().fill('Restoration channels');
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Delete Restoration channels' }).click();
    await app.confirm('Delete collection');
    await expect(dialog.getByText('Restoration channels')).toHaveCount(0);
    await page.keyboard.press('Escape');
    expect(await app.titlesInFeed()).toContain('My main competitor');
  });
});

test.describe('importing public videos', () => {
  const LINK = 'https://www.youtube.com/watch?v=aBcDeFgHiJ0';

  test.beforeEach(async ({ page, app }) => {
    await app.startProject();
    const headers = { 'Access-Control-Allow-Origin': '*' };
    await page.route('https://www.youtube.com/oembed?**', (route) => {
      const video = new URL(route.request().url()).searchParams.get('url') ?? '';
      if (!video.endsWith('aBcDeFgHiJ0')) {
        return route.fulfill({ status: 400, headers, body: 'Bad Request' });
      }
      return route.fulfill({
        headers,
        json: { title: 'A public video & its title', author_name: 'Public Channel' },
      });
    });
    await page.route('https://i.ytimg.com/vi/**', (route) =>
      route.fulfill({ headers, contentType: 'image/jpeg', body: fixture('thumbnail.jpg').buffer }),
    );
  });

  test('a pasted link brings the title, channel and thumbnail', async ({ page, app }) => {
    await pasteInto(page, { text: LINK });
    const dialog = page.getByRole('dialog', { name: 'Import from YouTube' });
    await expect(dialog.getByLabel('Video links')).toHaveValue(LINK);
    await dialog.getByRole('button', { name: 'Import video' }).click();

    await expect(app.notices).toContainText('Imported the video. Check the view counts.');
    await expect(app.title).toHaveValue('A public video & its title');
    await expect(app.details.getByLabel('Name')).toHaveValue('Public Channel');
    await expect(app.details.getByRole('link', { name: 'YouTube' })).toHaveAttribute('href', LINK);
    const card = app.stage.locator('[data-feed-id]').filter({ hasText: 'A public video' });
    await expect(card.locator('[data-yt-thumb] img')).toBeVisible();
  });

  test('links that fail stay in the form with the reason, and the rest are added', async ({
    page,
    app,
    watch,
  }) => {
    watch.allow(/status of 400/);
    await app.chooseFromMenu(
      app.feed.getByRole('button', { name: 'Add video' }),
      'From YouTube links',
    );
    const dialog = page.getByRole('dialog', { name: 'Import from YouTube' });
    await dialog
      .getByLabel('Video links')
      .fill(`${LINK}\nhttps://youtu.be/deletedVid0\nhttps://example.com/video`);
    await dialog.getByRole('button', { name: 'Import 3 videos' }).click();

    const problems = dialog.getByRole('alert');
    await expect(problems).toContainText('YouTube has no public video at that link.');
    await expect(problems).toContainText('That is not a YouTube video link.');
    await expect(dialog.getByLabel('Video links')).toHaveValue(
      'https://youtu.be/deletedVid0\nhttps://example.com/video',
    );
    await expect.poll(() => app.titlesInFeed()).toContain('A public video & its title');
  });

  test('more links than fit into one import wait for the next one', async ({ page, app }) => {
    const links = [...Array(23).keys()].map((number) => `${LINK}&t=${number}`);
    // Twice the same link is still one video.
    await pasteInto(page, { text: [links[0], ...links].join('\n') });
    const dialog = page.getByRole('dialog', { name: 'Import from YouTube' });
    await expect(dialog.getByText('The other 3 links stay here')).toBeVisible();
    await dialog.getByRole('button', { name: 'Import 20 videos' }).click();
    await expect(app.notices).toContainText('Imported 20 videos.');
    await expect(dialog.getByLabel('Video links')).toHaveValue(links.slice(20).join('\n'));
    await expect(dialog.getByText('links stay here')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Import 3 videos' }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await app.titlesInFeed()).length).toBeGreaterThan(23);
  });

  test('being offline is explained and nothing is lost', async ({ page, app, watch }) => {
    watch.allow(/Failed to load resource|NetworkError|ERR_|blocked/i);
    await page.route('https://www.youtube.com/**', (route) => route.abort());
    await pasteInto(page, { text: LINK });
    const dialog = page.getByRole('dialog', { name: 'Import from YouTube' });
    await dialog.getByRole('button', { name: 'Import video' }).click();
    await expect(dialog.getByRole('alert')).toContainText('YouTube could not be reached.');
    await expect(dialog.getByLabel('Video links')).toHaveValue(LINK);
    await expect(app.strip).toBeAttached();
  });
});

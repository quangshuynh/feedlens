import { expect, test } from './support/test';

test('everything loads from the subdirectory it is published in', async ({ page, app }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await app.openSample();
  await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
  await page.goto('#/projects');
  await page.goto('#/privacy');
  const files = requests.filter((url) => url.startsWith('http'));
  expect(files.length).toBeGreaterThan(10);
  for (const url of files) expect(new URL(url).pathname).toMatch(/^\/feedlens\//);
  // A second script could be gone when an open tab asks for it after a new version was published.
  expect(files.filter((url) => url.endsWith('.js'))).toHaveLength(1);
});

test('the licenses of bundled fonts and libraries are published too', async ({ page, watch }) => {
  // GitHub Pages declares the encoding of text files. The local server does not.
  watch.allow(/character encoding of the document was not declared/);
  await page.goto('#/about');
  await page.getByRole('link', { name: 'full licenses' }).click();
  await expect(page).toHaveURL(/\/feedlens\/licenses\.txt$/);
  for (const name of ['@fontsource/roboto', 'instrument-sans', 'lucide-react', 'react-dom']) {
    await expect(page.locator('body')).toContainText(name);
  }
});

test('a refresh on any page comes back to the same page', async ({ page }) => {
  for (const [path, heading] of [
    ['home', 'See how your next video stands out'],
    ['guide', 'Getting started'],
    ['about', 'About FeedLens'],
    ['privacy', 'Privacy'],
    ['projects', 'Projects'],
  ] as const) {
    await page.goto(`#/${path}`);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/feedlens/#/${path}$`));
  }
});

test('icons and the sharing image exist and match the page head', async ({ page, request }) => {
  await page.goto('');
  const icons = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
  expect(icons).toHaveLength(3);
  for (const url of icons) expect((await request.get(url)).ok(), url).toBe(true);

  const social = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(social).toBe('https://quangshuynh.github.io/feedlens/social.png');
  const image = await request.get('social.png');
  expect(image.headers()['content-type']).toBe('image/png');
  const bytes = await image.body();
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('the page may only talk to itself and to YouTube', async ({ page }) => {
  await page.goto('');
  const policy = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  const remote = [...(policy ?? '').matchAll(/https?:\/\/[^\s;]+/g)].map(([origin]) => origin);
  expect(remote).toEqual(['https://www.youtube.com', 'https://i.ytimg.com']);
  expect(policy).toContain("default-src 'self'");
  expect(policy).not.toContain("script-src 'self' 'unsafe-inline'");
});

test('nothing is stored or sent before someone does something', async ({ page, context }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

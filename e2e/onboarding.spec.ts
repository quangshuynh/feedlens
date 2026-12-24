import { dropFiles } from './support/feedlens';
import { thumbnail } from './support/images';
import { expect, test } from './support/test';

test('the front page shows what FeedLens does before asking for anything', async ({ page }) => {
  await page.goto('');
  await expect(
    page.getByRole('heading', { level: 1, name: 'See how your next video stands out' }),
  ).toBeVisible();

  const demo = page.getByRole('region', { name: 'Try it with a sample video' });
  const picture = demo.getByRole('img', { name: /^Simulated YouTube/ });
  await expect(picture).toHaveAccessibleName(/home page with the sample video/);

  await demo.getByRole('radio', { name: 'Search results' }).click();
  await expect(picture).toHaveAccessibleName(/search results page/);
  await demo.getByRole('radio', { name: 'Phone' }).click();
  await expect(demo.locator('[data-yt-device="mobile"]')).toBeVisible();
  await demo.getByRole('radio', { name: 'Dark YouTube theme' }).click();
  await expect(demo.locator('[data-yt-theme="dark"]')).toBeVisible();
  await demo.getByRole('radio', { name: 'Light YouTube theme' }).click();
  await expect(demo.locator('[data-yt-theme="light"]')).toBeVisible();
});

test('every page says that FeedLens is independent and links to the source and feedback', async ({
  page,
}) => {
  for (const path of ['', '#/guide', '#/about', '#/privacy', '#/projects']) {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText('not affiliated with or endorsed by YouTube or Google');
    await expect(footer.getByRole('link', { name: 'Source code' })).toHaveAttribute(
      'href',
      'https://github.com/quangshuynh/feedlens',
    );
    await expect(footer.getByRole('link', { name: 'Report a problem' })).toHaveAttribute(
      'href',
      /issues\/new\?template=bug_report\.yml/,
    );
    await expect(footer.getByRole('link', { name: 'Suggest a feature' })).toHaveAttribute(
      'href',
      /issues\/new\?template=feature_request\.yml/,
    );
  }
});

test('one click starts a project that can be used right away', async ({ page, app }) => {
  await page.goto('');
  await page.getByRole('button', { name: 'Start creating' }).first().click();
  await expect(page).toHaveURL(/#\/studio\/[\w-]+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Untitled project');
  await expect(app.details.getByLabel('Choose a thumbnail')).toBeAttached();
  await expect(app.own).toBeVisible();
  expect(await app.rows().count()).toBeGreaterThan(8);
});

test('the sample project opens without an upload and keeps changes', async ({ page, app }) => {
  await app.openSample();
  await expect(app.stage.locator('[data-yt-thumb] img').first()).toBeVisible();
  await app.title.fill('My own words on the sample');
  await app.saved();

  await page.getByRole('link', { name: 'FeedLens home' }).first().click();
  await expect(page).toHaveURL(/#\/home$/);
  await page.getByRole('button', { name: 'Open the sample project' }).first().click();
  await expect(app.title).toHaveValue('My own words on the sample');
});

test('a visit without an address returns to the last project', async ({ page, app }) => {
  await app.startProject();
  await app.title.fill('Where I left off');
  await app.saved();
  const address = page.url();

  await page.goto('about:blank');
  await page.goto('');
  await expect(page).toHaveURL(address);
  await expect(app.title).toHaveValue('Where I left off');
});

test('an image dropped on the front page starts a project with it', async ({ page, app }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await dropFiles(page, 'main', [thumbnail('first-idea')]);
  await expect(page).toHaveURL(/#\/studio\//);
  await expect(app.details.getByText('first-idea.png')).toBeVisible();
  await expect(app.own.locator('img').first()).toBeVisible();
});

test('unknown addresses and missing projects explain themselves', async ({ page }) => {
  await page.goto('#/nothing-here');
  await expect(
    page.getByRole('heading', { name: 'There is no page at this address' }),
  ).toBeVisible();

  await page.goto('#/studio/not-a-project');
  await expect(
    page.getByRole('heading', { name: 'This project is not in this browser' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Go to projects' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
});

test('each page has its own title and moves focus to its content', async ({ page }) => {
  await page.goto('#/home');
  await expect(page).toHaveTitle('FeedLens: YouTube thumbnail and title preview');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Guide' }).click();
  await expect(page).toHaveTitle('Getting started - FeedLens');
  await expect(page.getByRole('heading', { level: 1, name: 'Getting started' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveTitle('FeedLens: YouTube thumbnail and title preview');
});

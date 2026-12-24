import { download, dropFiles } from './support/feedlens';
import { BLUE, png, slowDownImages, thumbnail, type TestFile } from './support/images';
import { expect, test } from './support/test';

const projectFile = (name: string, contents: string | Buffer): TestFile => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.from(contents),
});

test('everything survives a refresh', async ({ page, app }) => {
  await app.startProject();
  await app.addThumbnails(thumbnail('one'), thumbnail('two', BLUE));
  await app.title.fill('Kept after a refresh');
  await app.details.getByLabel('Name').fill('My Channel');
  await app.details
    .getByLabel('Choose a channel picture')
    .setInputFiles(png('me.png', [80, 80], BLUE));
  await expect(app.details.getByRole('button', { name: 'Remove channel picture' })).toBeVisible();
  await app.show('Suggested videos');
  const feed = await app.titlesInFeed();
  await app.saved();

  await page.reload();
  await expect(app.variations()).toHaveCount(2);
  await expect(app.title).toHaveValue('Kept after a refresh');
  await expect(app.details.getByLabel('Name')).toHaveValue('My Channel');
  await expect(app.stage).toHaveAccessibleName('Simulated YouTube page: Suggested videos');
  await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
  expect(await app.titlesInFeed()).toEqual(feed);
});

test('an edit made just before leaving the page is not lost', async ({ page, app }) => {
  await app.startProject();
  await app.title.fill('Typed at the last second');
  await page.goto('#/projects');
  await page.getByRole('link', { name: 'Open Untitled project' }).click();
  await expect(app.title).toHaveValue('Typed at the last second');
});

test('images stay with the project they were given to', async ({ page, app }) => {
  await slowDownImages(page);
  await app.openSample();
  await app.startProject();
  await app.addThumbnails(thumbnail('for-the-new-project'));
  // The image is not ready yet when the next project is opened and gets one of its own.
  await page
    .getByRole('navigation', { name: 'Projects' })
    .getByRole('link', { name: 'Sample project' })
    .click();
  await dropFiles(page, 'body', [thumbnail('for-the-sample', BLUE)]);
  await expect(app.notices).toContainText('Preparing the image');
  await expect(app.variations()).toHaveCount(4);
  await expect(app.details.getByText('for-the-sample.png')).toBeVisible();
  await expect(app.notices).not.toContainText('Preparing');

  await page.goBack();
  await expect(app.variations()).toHaveCount(1);
  await expect(app.details.getByText('for-the-new-project.png')).toBeVisible();
});

test('projects can be renamed, copied and deleted', async ({ page, app }) => {
  await app.startProject();
  await page.getByRole('button', { name: 'Untitled project' }).click();
  await page.getByLabel('Project name').fill('Lens restoration');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lens restoration');
  await app.saved();

  await page.goto('#/projects');
  const options = (name: string) =>
    page.getByRole('button', { name: `Options for ${name}`, exact: true });
  await app.chooseFromMenu(options('Lens restoration'), 'Duplicate');
  await expect(page.locator('main li h2')).toHaveCount(2);
  const names = await page.locator('main li h2').allTextContents();
  const copy = names.find((name) => name !== 'Lens restoration') ?? '';
  expect(copy).toContain('Lens restoration');

  await app.chooseFromMenu(options(copy), 'Rename');
  await expect(page.getByLabel('Project name')).toBeFocused();
  await page.keyboard.type('Second idea');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Open Second idea' })).toBeVisible();

  await app.chooseFromMenu(options('Second idea'), 'Delete');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('link', { name: 'Open Second idea' })).toBeVisible();
  await app.chooseFromMenu(options('Second idea'), 'Delete');
  await app.confirm('Delete project');
  await expect(page.getByRole('link', { name: 'Open Second idea' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Open Lens restoration' })).toBeVisible();
});

test('the sample can be put back the way it was', async ({ page, app }) => {
  await app.openSample();
  const original = await app.title.inputValue();
  await app.title.fill('Changed');
  await app.saved();
  await page.goto('#/projects');
  await app.chooseFromMenu(
    page.getByRole('button', { name: 'Options for Sample project' }),
    'Restore original sample',
  );
  await app.confirm('Restore sample');
  await page.getByRole('link', { name: 'Open Sample project' }).click();
  await expect(app.title).toHaveValue(original);
});

test('a project file brings everything back after clearing the browser', async ({ page, app }) => {
  await app.startProject();
  await app.addThumbnails(thumbnail('keepsake'), thumbnail('other', BLUE));
  await app.title.fill('Backed up — with 日本語 and 🎧');
  await page.getByTestId('surrounding-images').setInputFiles(thumbnail('A rival', BLUE));
  await expect(app.title).toHaveValue('A rival');
  const feed = await app.titlesInFeed();
  const dialog = await app.openExport('Project file');
  await expect(dialog).toContainText('2 variations');
  const file = await download(page, () =>
    dialog.getByRole('button', { name: 'Download project file' }).click(),
  );
  expect(file.name).toBe('untitled-project.feedlens.json');

  await page.goto('#/projects');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await app.confirm('Delete everything');
  await expect(app.notices).toContainText('Everything was deleted from this browser.');
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
  const left = await page.evaluate(async () => {
    const databases = await indexedDB.databases();
    return { databases: databases.length, settings: localStorage.length };
  });
  expect(left.settings).toBe(0);

  await page.getByLabel('Import a project file').setInputFiles(projectFile(file.name, file.buffer));
  await expect(app.variations()).toHaveCount(2);
  await expect(app.title).toHaveValue('Backed up — with 日本語 and 🎧');
  await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
  expect(await app.titlesInFeed()).toEqual(feed);

  // Dropping the same file again makes a second project instead of overwriting the first.
  await app.saved();
  await dropFiles(page, 'main', [projectFile(file.name, file.buffer)]);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Untitled project 2');
});

test('files that are not valid projects are refused without side effects', async ({
  page,
  app,
}) => {
  await page.goto('#/projects');
  const field = page.getByLabel('Import a project file');
  for (const [file, message] of [
    [
      projectFile('cut-off.json', '{"app":"feedlens","version":1,"proj'),
      /damaged|not a FeedLens project/i,
    ],
    [projectFile('other.json', '{"hello":"world"}'), /not a FeedLens project/i],
    [projectFile('photo.json', thumbnail('x').buffer), /damaged|not a FeedLens project/i],
    [projectFile('empty.json', ''), /damaged|not a FeedLens project|empty/i],
  ] as const) {
    await field.setInputFiles(file);
    await expect(app.notices).toContainText(message);
    await app.notices.getByRole('button', { name: 'Dismiss' }).first().click();
  }
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
});

test('a project file with missing images still opens and says what is missing', async ({
  page,
  app,
}) => {
  await app.startProject();
  await app.addThumbnails(thumbnail('gone'));
  await app.title.fill('Without its picture');
  const dialog = await app.openExport('Project file');
  const { buffer } = await download(page, () =>
    dialog.getByRole('button', { name: 'Download project file' }).click(),
  );
  const contents = JSON.parse(buffer.toString()) as { assets: Record<string, unknown> };
  expect(Object.keys(contents.assets)).toHaveLength(1);
  contents.assets = {};
  // As on another computer, where the image is not stored either.
  await page.goto('#/projects');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await app.confirm('Delete everything');
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
  await page
    .getByLabel('Import a project file')
    .setInputFiles(projectFile('partial.feedlens.json', JSON.stringify(contents)));
  await expect(app.notices).toContainText('one image was missing or damaged');
  await expect(app.title).toHaveValue('Without its picture');
  await expect(app.details.getByText('This image is no longer stored')).toBeVisible();
});

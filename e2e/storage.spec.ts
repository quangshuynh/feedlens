import { thumbnail } from './support/images';
import { expect, test } from './support/test';

test('without browser storage everything works, and the risk is spelled out', async ({
  page,
  app,
}) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('Storage is blocked', 'SecurityError');
    };
  });
  await app.startProject();
  await app.addThumbnails(thumbnail('temporary'));
  await app.title.fill('Only for now');
  await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not saved' })).toBeVisible();
  await page.goto('#/projects');
  await expect(page.getByText('FeedLens cannot use this browser’s storage')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Untitled project' })).toBeVisible();
});

test('a full disk is reported at once, and saving resumes when there is room', async ({
  page,
  app,
}) => {
  await app.startProject();
  await app.saved();
  await page.evaluate(() => {
    const store = IDBObjectStore.prototype as unknown as Record<'put' | 'original', unknown>;
    store.original = store.put;
    store.put = () => {
      throw new DOMException('No room', 'QuotaExceededError');
    };
  });
  await app.title.fill('Too much');
  await expect(app.notices).toContainText('Your browser has run out of storage for this site.');
  await expect(page.getByRole('button', { name: 'Not saved' })).toBeVisible();

  // The warning leads to the way out: a project file.
  await page.getByRole('button', { name: 'Not saved' }).click();
  await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.evaluate(() => {
    const store = IDBObjectStore.prototype as unknown as Record<'put' | 'original', unknown>;
    store.put = store.original;
  });
  await app.title.fill('Fits again');
  await app.saved();
  await page.reload();
  await expect(app.title).toHaveValue('Fits again');
});

test('what was typed right before a reload is kept', async ({ page, app }) => {
  await app.startProject();
  await app.title.fill('First thought');
  await app.saved();
  // The reload comes long before the next automatic save would.
  await app.title.fill('Typed at the last moment');
  await page.reload();
  await expect(app.title).toHaveValue('Typed at the last moment');
});

test('a damaged project is set aside and the others stay usable', async ({ page, app }) => {
  await app.startProject();
  await app.saved();
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('feedlens');
        request.onerror = () => reject(new Error('No database'));
        request.onsuccess = () => {
          const transaction = request.result.transaction('projects', 'readwrite');
          transaction.objectStore('projects').put({ id: 'broken', doc: 'nonsense' });
          transaction.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
  );
  await page.goto('#/projects');
  await page.reload();
  await expect(page.getByText('One project is damaged and cannot be opened.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Untitled project' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByText('One project is damaged')).toHaveCount(0);
});

test('an image that went missing can be chosen again', async ({ page, app }) => {
  await app.startProject();
  await app.addThumbnails(thumbnail('fragile'));
  await expect(app.details.getByText('fragile.png')).toBeVisible();
  await app.saved();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const request = indexedDB.open('feedlens');
        request.onsuccess = () => {
          const transaction = request.result.transaction('assets', 'readwrite');
          transaction.objectStore('assets').clear();
          transaction.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await expect(app.details.getByText('This image is no longer stored')).toBeVisible();
  await app.details
    .getByLabel('Replace thumbnail', { exact: true })
    .setInputFiles(thumbnail('fragile'));
  await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
});

test('two tabs with the same project agree on the newest version', async ({
  page,
  app,
  context,
}) => {
  await app.startProject();
  await app.title.fill('From the first tab');
  await app.saved();
  const second = await context.newPage();
  await second.goto(page.url());
  const title = second.getByRole('region', { name: 'Details' }).getByRole('textbox', {
    name: 'Title',
    exact: true,
  });
  await expect(title).toHaveValue('From the first tab');
  await title.fill('From the second tab');
  await expect(app.title).toHaveValue('From the second tab');
});

test('damaged settings fall back to the defaults', async ({ page, app }) => {
  await page.addInitScript(() => localStorage.setItem('feedlens:preferences', '{"theme":42,"feed'));
  await app.startProject();
  await expect(app.feed).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', /^(light|dark)$/);
});

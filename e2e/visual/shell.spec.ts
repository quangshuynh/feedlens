import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../support/test';
import { useStandIns } from '../support/stand-ins';

test.beforeEach(({ page }) => useStandIns(page));

/** The pointer rests in a corner, so nothing is highlighted by accident. */
async function expectLook(page: Page, name: string, mask: Locator[] = []): Promise<void> {
  await page.mouse.move(0, 0);
  await expect.soft(page).toHaveScreenshot(`${name}.png`, { mask });
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ viewport: { width: 1440, height: 900 }, colorScheme: theme });

    test('front page and workspace', async ({ page, app }) => {
      await page.goto('#/home');
      await expect(page.locator('[data-yt-theme]').first()).toBeVisible();
      await expectLook(page, `front-page-${theme}`);

      await app.openSample();
      await app.saved();
      await expectLook(page, `workspace-${theme}`);
    });

    test('comparison and projects', async ({ page, app }) => {
      await app.openSample();
      await page.getByRole('link', { name: 'Compare' }).click();
      for (const view of ['Cards', 'Sizes', 'Titles']) {
        await page.getByRole('radio', { name: view }).click();
        await app.saved();
        await expectLook(page, `compare-${view.toLowerCase()}-${theme}`);
      }
      await page.goto('#/projects');
      await expect(page.getByRole('link', { name: 'Open Sample project' })).toBeVisible();
      // The space used differs between browsers.
      await expectLook(page, `projects-${theme}`, [page.getByText('This site uses about')]);
    });

    test('export', async ({ page, app }) => {
      await app.openSample();
      await app.saved();
      const dialog = await app.openExport('Side by side');
      await expect(dialog.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
      await expectLook(page, `export-${theme}`);
    });
  });
}

test.describe('on a tablet', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true });

  test('workspace', async ({ page, app }) => {
    await app.openSample();
    await app.saved();
    await expectLook(page, 'tablet-workspace');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark' });

  test('front page and workspace', async ({ page, app }) => {
    await page.goto('#/home');
    await expect(page.locator('[data-yt-theme]').first()).toBeVisible();
    await expectLook(page, 'phone-front-page');

    await app.openSample();
    const tabs = page.getByRole('navigation', { name: 'Workspace' });
    for (const tab of ['Edit', 'Preview', 'Feed']) {
      await tabs.getByRole('button', { name: tab }).tap();
      await expectLook(page, `phone-${tab.toLowerCase()}`);
    }
    await tabs.getByRole('link', { name: 'Compare' }).tap();
    await expectLook(page, 'phone-compare');
  });
});

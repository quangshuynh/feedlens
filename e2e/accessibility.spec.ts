import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { tabKey } from './support/feedlens';
import { expect, test } from './support/test';

/** The rules of WCAG 2.2 A and AA, plus axe's best practices. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/**
 * The simulated page has YouTube's own colors and structure, so it is left out here. It is
 * marked up as a picture of a page, and everything in it is also in the feed list.
 */
async function expectAccessible(page: Page, about: string, within = 'html'): Promise<void> {
  const axe = new AxeBuilder({ page }).withTags(TAGS).include(within).exclude('.yt');
  const { violations } = await axe.analyze();
  const found = violations.map(({ id, help, nodes }) => ({
    id,
    help,
    where: nodes
      .slice(0, 4)
      .map(({ target, failureSummary }) => [target.join(' '), failureSummary]),
  }));
  expect.soft(found, about).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });
    // The rules look at the document and its styles, which are the same in every browser.
    test.skip(({ browserName }) => browserName !== 'chromium');
    test.slow();

    test('the pages', async ({ page }) => {
      for (const path of ['home', 'guide', 'about', 'privacy', 'projects', 'nothing-here']) {
        await page.goto(`#/${path}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectAccessible(page, path);
      }
    });

    test('the workspace and its dialogs', async ({ page, app }) => {
      await app.openSample();
      await expectAccessible(page, 'workspace');

      await app.stage.locator('[data-feed-id]').first().click();
      await expectAccessible(page, 'details of another video');
      await app.details.getByRole('button', { name: 'Back to your video' }).click();

      await app.openExport('Feedback sheet');
      await expectAccessible(page, 'export');
      await page.keyboard.press('Escape');

      await app.feed.getByRole('button', { name: 'Collections' }).click();
      await expect(page.getByRole('dialog', { name: 'Collections' })).toBeVisible();
      await expectAccessible(page, 'collections');
      await page.keyboard.press('Escape');

      await app.details.getByRole('button', { name: 'Measure contrast' }).click();
      await expect(page.getByRole('button', { name: /^Point 1/ })).toBeVisible();
      await expectAccessible(page, 'contrast');
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectAccessible(page, 'shortcuts');
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Lens', exact: true }).click();
      await expect(page.getByRole('radiogroup', { name: 'Lens' })).toBeVisible();
      await expectAccessible(page, 'lens');
      await page.keyboard.press('Escape');

      await app.title.fill('x'.repeat(120));
      await expectAccessible(page, 'advice about a long title');
    });

    test('the comparison views', async ({ page, app }) => {
      await app.openSample();
      await page.keyboard.press('Escape');
      await page.getByRole('link', { name: 'Compare' }).click();
      for (const name of ['Cards', 'In feed', 'Flip', 'Sizes', 'Titles']) {
        await page.getByRole('radio', { name, exact: true }).click();
        await expectAccessible(page, name);
      }
      await page.getByRole('radio', { name: 'Cards', exact: true }).click();
      await page.getByRole('button', { name: 'Variations', exact: true }).click();
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('menu')).toBeVisible();
      // Everything else is hidden from assistive technology while a menu is open.
      await expectAccessible(page, 'menu', '[role="menu"]');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Blind test' }).click();
      await expectAccessible(page, 'blind test');
      await page.getByRole('button', { name: 'I would click this' }).first().click();
      await page.getByRole('button', { name: 'Reveal picks' }).click();
      await expectAccessible(page, 'blind test results');
    });

    test('a phone', async ({ page, app }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('#/home');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectAccessible(page, 'home');
      await page.getByRole('button', { name: 'Open the sample project' }).first().click();
      const tabs = page.getByRole('navigation', { name: 'Workspace' });
      for (const name of ['Edit', 'Preview', 'Feed']) {
        await tabs.getByRole('button', { name }).click();
        await expectAccessible(page, name);
      }
      await tabs.getByRole('link', { name: 'Compare' }).click();
      await expect(app.variations()).toHaveCount(0);
      await expectAccessible(page, 'compare');
      await page.goto('#/projects');
      await expect(page.getByRole('link', { name: 'Open Sample project' })).toBeVisible();
      await expectAccessible(page, 'projects');
    });
  });
}

test('the keyboard focus is always visible', async ({ page, app, browserName }) => {
  test.slow();
  const tab = tabKey(browserName);
  await app.openSample();
  await app.saved();
  // A fresh page starts at the top, so one round reaches every control.
  await page.reload();
  await expect(app.stage).toBeVisible();

  const seen: string[] = [];
  for (let step = 0; step < 150; step += 1) {
    await page.keyboard.press(tab);
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      // File fields pass the ring on to the label that is shown for them.
      const style = getComputedStyle(element.closest('label') ?? element);
      const outline = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth);
      // Text fields color their border as well.
      const border = style.borderColor === style.outlineColor ? parseFloat(style.borderWidth) : 0;
      return {
        name: element.getAttribute('aria-label') ?? element.textContent.slice(0, 40),
        // The handles between the panels draw a line instead.
        handle: element.getAttribute('role') === 'separator',
        ring: outline + border,
      };
    });
    // After the last control, the focus moves on to the buttons of the browser.
    if (!focused) break;
    seen.push(focused.name);
    if (!focused.handle) expect.soft(focused.ring, focused.name).toBeGreaterThanOrEqual(2);
  }
  // One control from each part of the workspace, in reading order.
  const landmarks = ['Feed list', 'Collections', 'Mark your video', 'Remove thumbnail'];
  const order = landmarks.map((name) => seen.indexOf(name));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(seen).toContain('Simulated YouTube page: Home');
});

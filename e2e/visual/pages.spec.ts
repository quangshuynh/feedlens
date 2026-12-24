import type { SurfaceName } from '../support/feedlens';
import { expect, test } from '../support/test';
import { useStandIns } from '../support/stand-ins';

const SURFACES: readonly (readonly [SurfaceName, string])[] = [
  ['Home', 'home'],
  ['Search results', 'search'],
  ['Suggested videos', 'suggested'],
  ['Channel videos', 'channel'],
  ['Subscriptions', 'subscriptions'],
];

// Large enough to show a 1440 pixel page and a whole phone at their natural size.
test.use({ viewport: { width: 1600, height: 1200 } });

for (const theme of ['light', 'dark'] as const) {
  for (const device of ['Desktop', 'Phone'] as const) {
    test(`simulated ${device.toLowerCase()} pages, ${theme}`, async ({ page, app }) => {
      await page.emulateMedia({ colorScheme: theme });
      await useStandIns(page);
      await app.openSample();
      await page.getByRole('button', { name: 'Feed list', exact: true }).click();
      await page.getByRole('button', { name: 'Details', exact: true }).click();
      await page.getByRole('button', { name: 'Mark your video' }).click();
      await page.getByRole('radio', { name: device }).click();

      for (const [surface, name] of SURFACES) {
        await app.show(surface);
        await expect
          .soft(app.stage)
          .toHaveScreenshot(`${name}-${device.toLowerCase()}-${theme}.png`);
      }
    });
  }
}

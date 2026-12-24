import type { Locator, Page } from '@playwright/test';
import type { SurfaceName } from './support/feedlens';
import { expect, test } from './support/test';

/** The list in the details names every place that cuts titles off. Each is a page to look at. */
const PLACES: readonly { name: string; device: 'Desktop' | 'Phone'; surface: SurfaceName }[] = [
  { name: 'Home', device: 'Desktop', surface: 'Home' },
  { name: 'Search results', device: 'Desktop', surface: 'Search results' },
  { name: 'Suggested videos', device: 'Desktop', surface: 'Suggested videos' },
  { name: 'Channel page', device: 'Desktop', surface: 'Channel videos' },
  { name: 'Phone feeds', device: 'Phone', surface: 'Subscriptions' },
  { name: 'Phone channel page', device: 'Phone', surface: 'Channel videos' },
];

const TITLES = [
  'I Restored a $12 Camera Lens and It Beat My New One in Almost Every Photographic Situation',
  'My First Good Loaf Took 23 Tries. Here’s Everything I Was Doing Wrong Before It Worked',
  'Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz 🎬 kurz erklärt 👨‍👩‍👧 für alle, die es eilig haben',
];

const charactersOf = (text: string) =>
  [...new Intl.Segmenter().segment(text)].map(({ segment }) => segment);

/** Shows this much of the title and an ellipsis, on the same lines, without cutting anything off. */
function drawAsListed(title: Locator, characters: number) {
  return title.evaluate((element, count) => {
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text;
    const visible = [...new Intl.Segmenter().segment(text.data)]
      .slice(0, count)
      .map(({ segment }) => segment);
    const range = document.createRange();
    let drawn = '';
    let line: number | undefined;
    let at = 0;
    for (const character of visible) {
      range.setStart(text, at);
      at += character.length;
      range.setEnd(text, at);
      const { top, width } = range.getBoundingClientRect();
      if (width > 0 && line !== undefined && top > line + 4) drawn += '\n';
      if (width > 0) line = top;
      drawn += character;
    }
    const copy = element.cloneNode(false) as HTMLElement;
    Object.assign(copy.style, { display: 'block', webkitLineClamp: 'none', whiteSpace: 'pre' });
    copy.textContent = `${drawn.replace(/ +(?=\n)/g, '')}…`;
    copy.dataset.copy = '';
    element.replaceWith(copy);
    Object.assign(window, { putBack: () => copy.replaceWith(element) });
  }, characters);
}

/** Where the writing ends on the last line, in pixels from the left. */
function endOfWriting(page: Page, picture: Buffer, lines: number): Promise<number> {
  return page.evaluate(
    async ([data, count]) => {
      const response = await fetch(`data:image/png;base64,${data}`);
      const image = await createImageBitmap(await response.blob());
      const canvas = document.createElement('canvas');
      const height = Math.floor(image.height / count);
      canvas.width = image.width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No canvas');
      context.drawImage(image, 0, height - image.height);
      const { data: pixels } = context.getImageData(0, 0, image.width, height);
      for (let x = image.width - 1; x >= 0; x -= 1) {
        for (let y = 0; y < height; y += 1) {
          if ((pixels[(y * image.width + x) * 4] ?? 255) < 150) return x;
        }
      }
      return 0;
    },
    [picture.toString('base64'), lines] as const,
  );
}

for (const { name, device, surface } of PLACES) {
  test(`the list of cut-off points is right about: ${name}`, async ({ page, app }) => {
    await app.startProject();
    await page.getByRole('radio', { name: device }).click();
    await app.show(surface);
    await app.chooseFromMenu(page.getByRole('button', { name: /^Zoom/ }), '100%');
    const row = app.details.getByRole('listitem').filter({ hasText: new RegExp(`^${name}`) });
    const shown = app.own.locator('[data-yt-title]');
    const sharpness = await page.evaluate(() => window.devicePixelRatio);
    for (const title of TITLES) {
      await app.title.fill(title);
      await expect(shown).toHaveText(title);
      const { cut, lines } = await shown.evaluate((element) => ({
        cut: element.scrollHeight > element.clientHeight + 2,
        lines: Math.round(element.clientHeight / parseFloat(getComputedStyle(element).lineHeight)),
      }));
      if (!cut) {
        await expect.soft(row, title).toContainText('Fits');
        continue;
      }
      const [, characters] = /Shows (\d+) of/.exec(await row.innerText()) ?? [];
      const real = await shown.screenshot();
      await drawAsListed(shown, Number(characters));
      const listed = await app.own.locator('[data-copy]').screenshot();
      await page.evaluate(() => (window as unknown as { putBack: () => void }).putBack());
      const ends = [await endOfWriting(page, real, lines), await endOfWriting(page, listed, lines)];
      const difference = Math.abs((ends[0] ?? 0) - (ends[1] ?? 0));
      // Behind a whole word, some browsers show the space as well.
      const space = charactersOf(title)[Number(characters)] === ' ' ? 5 * sharpness : 0;
      expect
        .soft(difference, `${title}, ${characters} characters, ${ends.join(' and ')}`)
        .toBeLessThanOrEqual(2 + space);
    }
  });
}

import { readFile } from 'node:fs/promises';
import { expect, type Download, type Locator, type Page } from '@playwright/test';
import type { TestFile } from './images';

/** Safari on a Mac tabs to buttons and links only with Option held. WebKit does so everywhere. */
export const tabKey = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

export type SurfaceName =
  'Home' | 'Search results' | 'Suggested videos' | 'Channel videos' | 'Subscriptions';

/** What a person can do in FeedLens, in the words of the interface. */
export class FeedLens {
  readonly page: Page;
  readonly details: Locator;
  readonly feed: Locator;
  readonly strip: Locator;
  readonly stage: Locator;
  readonly notices: Locator;
  readonly title: Locator;
  /** The creator's own video on the simulated page. */
  readonly own: Locator;

  constructor(page: Page) {
    this.page = page;
    this.details = page.getByRole('region', { name: 'Details' });
    // Found by attribute instead of role, because an open dialog hides these from the role tree.
    this.feed = page.locator('section[aria-label="Feed"]');
    this.strip = page.locator('section[aria-label="Variations"]');
    this.stage = page.locator('[role="region"][aria-label^="Simulated YouTube page"]');
    this.notices = page.locator('[data-notices]');
    this.title = this.details.getByRole('textbox', { name: 'Title', exact: true });
    this.own = this.stage.locator('[data-feed-id="own"]');
  }

  /** Opens the front page and starts an empty project from there. */
  async startProject(): Promise<void> {
    await this.page.goto('#/home');
    await this.page.getByRole('button', { name: 'Start creating' }).first().click();
    await expect(this.strip).toBeVisible();
  }

  async openSample(): Promise<void> {
    await this.page.goto('#/home');
    await this.page.getByRole('button', { name: 'Open the sample project' }).first().click();
    await expect(this.variations()).toHaveCount(3);
  }

  /** Every variation in the strip, or the one with this name. */
  variations(name?: string): Locator {
    const pattern = name === undefined ? /^Variation .+: / : new RegExp(`^Variation ${name}: `);
    return this.strip.getByRole('button', { name: pattern });
  }

  async addThumbnails(...files: TestFile[]): Promise<void> {
    await this.page.getByLabel('Add thumbnails as variations').setInputFiles(files);
  }

  /** The rows of the feed list, in order. */
  rows(): Locator {
    return this.feed.getByRole('listitem');
  }

  async titlesInFeed(): Promise<string[]> {
    return this.stage.locator('[data-feed-id] [data-yt-title]').allTextContents();
  }

  /** Opens a menu and picks the entry that starts with these words. */
  async chooseFromMenu(trigger: Locator, item: string): Promise<void> {
    await trigger.click();
    await this.page
      .getByRole('menu')
      .locator('[role^="menuitem"]')
      .filter({ hasText: new RegExp(`^${item}`) })
      .click();
  }

  async show(surface: SurfaceName): Promise<void> {
    const toolbar = this.page.getByRole('group', { name: 'Preview settings' });
    await this.chooseFromMenu(
      toolbar.getByRole('button', {
        name: /^(Home|Search results|Suggested videos|Channel videos|Subscriptions)$/,
      }),
      surface,
    );
    await expect(this.stage).toHaveAccessibleName(`Simulated YouTube page: ${surface}`);
  }

  /** Waits until the browser has stored the last change. */
  async saved(): Promise<void> {
    await expect(this.page.getByText('Saved', { exact: true })).toBeVisible();
  }

  async confirm(action: string): Promise<void> {
    await this.page.getByRole('alertdialog').getByRole('button', { name: action }).click();
  }

  async openExport(kind?: string): Promise<Locator> {
    await this.page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = this.page.getByRole('dialog', { name: 'Export' });
    if (kind) await dialog.getByRole('radio', { name: new RegExp(`^${kind}\\b`) }).click();
    return dialog;
  }
}

/** Runs an action that saves a file, and returns the file. */
export async function download(
  page: Page,
  action: () => Promise<void>,
): Promise<{ name: string; buffer: Buffer }> {
  const [file]: [Download, void] = await Promise.all([page.waitForEvent('download'), action()]);
  return { name: file.suggestedFilename(), buffer: await readFile(await file.path()) };
}

/**
 * Drags with the mouse and lets go once the target has made room, as people do. `dragTo` lets go
 * within the same millisecond as its last movement, before a list has worked out the new order.
 */
export async function drag(item: Locator, target: Locator): Promise<void> {
  const page = item.page();
  await item.hover();
  const before = await target.boundingBox();
  if (!before) throw new Error('There is nothing to drag to.');
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2, { steps: 12 });
  await expect.poll(() => target.boundingBox()).not.toEqual(before);
  await page.mouse.up();
}

const encode = (files: readonly TestFile[]) =>
  files.map(({ name, mimeType, buffer }) => ({
    name,
    type: mimeType,
    data: buffer.toString('base64'),
  }));

/** Drags files from outside the browser onto a part of the page. */
export async function dropFiles(
  page: Page,
  target: string,
  files: readonly TestFile[],
): Promise<void> {
  const dataTransfer = await page.evaluateHandle((items) => {
    const transfer = new DataTransfer();
    for (const { name, type, data } of items) {
      const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
      transfer.items.add(new File([bytes], name, { type }));
    }
    return transfer;
  }, encode(files));
  for (const step of ['dragenter', 'dragover', 'drop']) {
    await page.dispatchEvent(target, step, { dataTransfer });
  }
}

/** Sends what a paste would bring, without needing the clipboard permission. */
export async function pasteInto(
  page: Page,
  { files = [], text = '' }: { files?: readonly TestFile[]; text?: string },
): Promise<void> {
  await page.evaluate(
    ({ items, words }) => {
      const transfer = new DataTransfer();
      for (const { name, type, data } of items) {
        const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
        transfer.items.add(new File([bytes], name, { type }));
      }
      if (words) transfer.setData('text/plain', words);
      const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
      // Browsers disagree on whether the constructor may fill this in.
      Object.defineProperty(event, 'clipboardData', { value: transfer });
      (document.activeElement ?? document.body).dispatchEvent(event);
    },
    { items: encode(files), words: text },
  );
}

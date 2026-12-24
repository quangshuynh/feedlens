import { drag, dropFiles, pasteInto } from './support/feedlens';
import { BLUE, fixture, png, sampleArt, thumbnail } from './support/images';
import { expect, test } from './support/test';

test.describe('adding a thumbnail', () => {
  test.beforeEach(({ app }) => app.startProject());

  test('choosing a file shows it at once, with its facts', async ({ app }) => {
    await app.details.getByLabel('Choose a thumbnail').setInputFiles(thumbnail('coast'));
    await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
    await expect(app.details.getByText('coast.png')).toBeVisible();
    await expect(app.details.getByRole('definition')).toContainText([
      '1280 × 720',
      '16:9',
      /KB$/,
      'PNG',
    ]);
  });

  test('dropping one fills the empty variation, and the next one adds another', async ({
    page,
    app,
  }) => {
    await dropFiles(page, 'main', [thumbnail('first')]);
    await expect(app.details.getByText('first.png')).toBeVisible();
    await expect(app.variations()).toHaveCount(1);

    await dropFiles(page, 'main', [thumbnail('second', BLUE)]);
    await expect(app.notices).toContainText('Added as variation B.');
    await expect(app.variations()).toHaveCount(2);
    await expect(app.details.getByText('second.png')).toBeVisible();

    await app.notices.getByRole('button', { name: 'Undo' }).click();
    await expect(app.variations()).toHaveCount(1);
    await expect(app.details.getByText('first.png')).toBeVisible();
  });

  test('pasting a copied image works from anywhere on the page', async ({ page, app }) => {
    const { buffer, mimeType } = thumbnail('image');
    await pasteInto(page, { files: [{ name: 'image.png', mimeType, buffer }] });
    await expect(app.details.getByText('Pasted image.png')).toBeVisible();
    await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
  });

  test('pasting text into the title does not touch the thumbnail', async ({ page, app }) => {
    await app.title.focus();
    await pasteInto(page, { files: [thumbnail('stray')], text: 'Some words' });
    await expect(app.details.getByLabel('Choose a thumbnail')).toBeAttached();
  });

  test('reads PNG, JPEG and WebP', async ({ app }) => {
    for (const [file, format] of [
      [thumbnail('drawing'), 'PNG'],
      [fixture('thumbnail.jpg'), 'JPEG'],
      [sampleArt('project/lens-price.webp'), 'WebP'],
    ] as const) {
      await app.details.getByLabel(/^(Choose a|Replace) thumbnail$/).setInputFiles(file);
      await expect(app.details.getByText(file.name)).toBeVisible();
      await expect(app.details.getByRole('definition').last()).toHaveText(format);
    }
  });

  test('reads AVIF, or says that this browser cannot', async ({ page, app }) => {
    const file = fixture('thumbnail.avif');
    const supported = await page.evaluate(async (data) => {
      const blob = await (await fetch(`data:image/avif;base64,${data}`)).blob();
      return createImageBitmap(blob).then(
        () => true,
        () => false,
      );
    }, file.buffer.toString('base64'));
    await app.details.getByLabel('Choose a thumbnail').setInputFiles(file);
    if (supported) await expect(app.details.getByText('thumbnail.avif')).toBeVisible();
    else await expect(app.notices).toContainText('This browser cannot open that AVIF image');
  });

  test('turns a sideways phone photo the right way up', async ({ app }) => {
    await app.details.getByLabel('Choose a thumbnail').setInputFiles(fixture('rotated.jpg'));
    await expect(app.details.getByRole('definition').first()).toHaveText('320 × 180');
  });

  test('gives advice about size and shape without blocking anything', async ({ app }) => {
    await app.details
      .getByLabel('Choose a thumbnail')
      .setInputFiles(png('square.png', [500, 500], BLUE));
    await expect(app.details.getByText('at least 640 pixels wide')).toBeVisible();
    await expect(app.details.getByText('The shape is 1:1, not 16:9')).toBeVisible();
    await expect(app.own.locator('[data-yt-thumb] img')).toBeVisible();
  });

  test('refuses files it cannot use and says why', async ({ app }) => {
    const field = app.details.getByLabel('Choose a thumbnail');
    // Cut off inside the header. Some browsers show what they can of an image cut off later.
    const broken = thumbnail('broken').buffer.subarray(0, 20);
    const refusals = [
      [
        { name: 'loop.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a....') },
        'GIF files are not supported',
      ],
      [
        { name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0) },
        '"empty.png" is empty',
      ],
      [
        { name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from('just text') },
        '"notes.png" is not an image FeedLens can read',
      ],
      [{ name: 'broken.png', mimeType: 'image/png', buffer: broken }, '"broken.png" looks damaged'],
    ] as const;
    for (const [file, message] of refusals) {
      await field.setInputFiles(file);
      await expect(app.notices).toContainText(message);
    }
    await expect(field).toBeAttached();
    await expect(app.variations()).toHaveCount(1);
  });

  test('refuses a file that is far too large before reading it', async ({ page, app }) => {
    // Sending 100 MB through the test protocol would be slow, so the page makes the file itself.
    await page.evaluate(() => {
      const transfer = new DataTransfer();
      const huge = new Uint8Array(100 * 1024 ** 2 + 1);
      transfer.items.add(new File([huge], 'poster.png', { type: 'image/png' }));
      const event = new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: transfer,
      });
      document.querySelector('main')?.dispatchEvent(event);
    });
    await expect(app.notices).toContainText('The largest image FeedLens can open is 100 MB.');
  });
});

test.describe('the title and details', () => {
  test.beforeEach(({ app }) => app.startProject());

  test('typing changes every place the title appears, with no button to press', async ({
    page,
    app,
  }) => {
    await app.title.pressSequentially('Repairing a 1968 lens');
    await expect(app.own.locator('[data-yt-title]')).toHaveText('Repairing a 1968 lens');
    await expect(app.variations('A')).toHaveAccessibleName('Variation A: Repairing a 1968 lens');
    await expect(app.rows().filter({ hasText: 'Yours, variation A' })).toContainText(
      'Repairing a 1968 lens',
    );
    await app.show('Search results');
    await expect(app.own.locator('[data-yt-title]')).toHaveText('Repairing a 1968 lens');
    await expect(page.locator('[data-yt-theme]').first()).toContainText('Repairing a 1968 lens');
  });

  test('counts emoji and other scripts the way people read them', async ({ app }) => {
    const title = '👩‍🚀🇻🇳 Đi bộ 1.000 km — 日本を歩く مرحبا 👨‍👩‍👧‍👦';
    await app.title.fill(title);
    await expect(app.own.locator('[data-yt-title]')).toHaveText(title);
    const characters = [...new Intl.Segmenter().segment(title)].length;
    await expect(app.details.getByText(`${characters} of 100`)).toBeVisible();
  });

  test('a long name in Hebrew shows its beginning in every list', async ({ page, app }) => {
    const words = 'איך שיפצתי עדשה ישנה לגמרי בשנים עשר דולר וקיבלתי תמונות יפות יותר מאשר בחדשה';
    /** Whether the first letter is inside the part of the element that people see. */
    const showsBeginning = (element: Element) => {
      const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text;
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, 1);
      const letter = range.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return letter.left >= box.left - 1 && letter.right <= box.right + 1;
    };
    await app.title.fill(words);
    await expect(app.title).toHaveCSS('direction', 'rtl');
    expect(await app.feed.getByText(words).evaluate(showsBeginning)).toBe(true);

    await page.getByRole('button', { name: 'Untitled project' }).click();
    await page.getByLabel('Project name').fill(words);
    await page.keyboard.press('Enter');
    await app.saved();
    await page.goto('#/projects');
    const name = page.getByRole('heading', { name: words });
    expect(await name.evaluate(showsBeginning)).toBe(true);
  });

  test('shows where a long title is cut off and warns past 100 characters', async ({ app }) => {
    const long =
      'I spent an entire year restoring one forgotten camera lens and this is what it taught me about patience and glass';
    await app.title.fill(long);
    await expect(app.details.getByText(`${long.length} of 100`)).toBeVisible();
    await expect(app.details.getByText('YouTube titles stop at 100 characters.')).toBeVisible();
    await expect(app.details.getByText(/^Shows \d+ of 113$/).first()).toBeVisible();

    // The simulated page cuts it after two lines, as YouTube does.
    const box = app.own.locator('[data-yt-title]');
    const { shown, full, line } = await box.evaluate((element) => ({
      shown: element.clientHeight,
      full: element.scrollHeight,
      line: parseFloat(getComputedStyle(element).lineHeight),
    }));
    expect(Math.round(shown / line)).toBe(2);
    expect(full).toBeGreaterThan(shown);

    await app.title.fill('Hm');
    await expect(app.details.getByText(/^Shows \d+ of/)).toHaveCount(0);
    await expect(app.details.getByText('2 of 100')).toBeVisible();
  });

  test('length, views, age and channel change the simulated page', async ({ app }) => {
    const { details, own } = app;
    await details.getByLabel('Length').fill('1:02:03');
    await details.getByLabel('Views').fill('1.25M');
    await details.getByLabel('Uploaded', { exact: true }).fill('5');
    await details.getByLabel('Uploaded, unit').selectOption('week');
    await details.getByLabel('Name').fill('Glass and Brass');
    await details.getByRole('switch', { name: 'Verified channel' }).click();
    await details
      .getByLabel('Choose a channel picture')
      .setInputFiles(png('me.png', [96, 96], BLUE));

    await expect(own).toContainText('1:02:03');
    await expect(own).toContainText('1.2M');
    await expect(own).toContainText('5w ago');
    await expect(own).toContainText('Glass and Brass');
    await expect(own.locator('img')).toHaveCount(1);
    await expect(details.getByRole('button', { name: 'Remove channel picture' })).toBeVisible();
  });

  test('a value that makes no sense is refused and the last good one stays', async ({ app }) => {
    const length = app.details.getByLabel('Length');
    await length.fill('4:30');
    await expect(app.own).toContainText('4:30');
    await length.fill('a while');
    await expect(app.details.getByText('Not a length. Try 12:34.')).toBeVisible();
    await length.blur();
    await expect(app.own).toContainText('4:30');
    await expect(length).toHaveValue('4:30');
    // The reason stays until the next try.
    await expect(app.details.getByText('Not a length. Try 12:34.')).toBeVisible();
    await length.fill('5:00');
    await expect(app.details.getByText('Not a length. Try 12:34.')).toBeHidden();

    const views = app.details.getByLabel('Views');
    await views.fill('1,5K');
    await expect(app.own).toContainText('1.5K');
    await views.fill('lots');
    await views.press('Enter');
    await expect(views).toHaveValue('1,500');
    await expect(app.details.getByText('Not a number. Try 12.5K.')).toBeVisible();
  });
});

test.describe('variations', () => {
  test.beforeEach(({ app }) => app.openSample());

  test('a section of the details that was closed stays closed', async ({ page, app }) => {
    const section = app.details.getByRole('button', { name: 'Where the title is cut off' });
    await expect(section).toHaveAttribute('aria-expanded', 'true');
    await section.click();
    await expect(section).toHaveAttribute('aria-expanded', 'false');
    await app.variations('B').click();
    await expect(app.variations('B')).toHaveAttribute('aria-current', 'true');
    await expect(section).toHaveAttribute('aria-expanded', 'false');
    await page.reload();
    await expect(section).toHaveAttribute('aria-expanded', 'false');
    await section.click();
    await expect(app.details.getByText(/^Search results/)).toBeVisible();
  });

  test('can be duplicated, renamed, moved and deleted from the strip', async ({ page, app }) => {
    const options = (name: string) =>
      app.strip.getByRole('button', { name: `Options for variation ${name}` });

    await app.chooseFromMenu(options('A'), 'Duplicate');
    await expect(app.variations()).toHaveCount(4);

    // Typed with the keyboard, because letters that miss the field change the preview instead.
    await app.chooseFromMenu(options('B'), 'Rename');
    await expect(app.strip.getByLabel('Variation name')).toBeFocused();
    await page.keyboard.type('Split');
    await page.keyboard.press('Enter');
    await expect(app.variations('Split')).toBeVisible();

    await app.chooseFromMenu(options('Split'), 'Move left');
    await app.chooseFromMenu(options('C'), 'Delete');
    await expect(app.variations('C')).toHaveCount(0);
    await expect(app.notices).toContainText('Deleted variation C.');
    await app.notices.getByRole('button', { name: 'Undo' }).click();
    await expect(app.variations('C')).toBeVisible();
  });

  test('can be started from a title alone', async ({ app }) => {
    const title = await app.title.inputValue();
    await app.strip.getByRole('button', { name: 'Or start with a title' }).click();
    await expect(app.variations()).toHaveCount(4);
    await expect(app.title).toHaveValue(title);
    await expect(app.details.getByLabel('Choose a thumbnail')).toBeAttached();
  });

  test('can be dragged into another order', async ({ app }) => {
    await drag(app.variations('A'), app.variations('C'));
    await expect(app.variations().last()).toHaveAccessibleName(/^Variation A: /);
  });

  test('several files at once become several variations', async ({ app }) => {
    await app.addThumbnails(thumbnail('one'), thumbnail('two', BLUE));
    await expect(app.notices).toContainText('Added 2 variations.');
    await expect(app.variations()).toHaveCount(5);
  });
});

test('undo and redo step through edits, and typing counts as one step', async ({ page, app }) => {
  await app.startProject();
  await app.title.pressSequentially('First title');
  await app.details.getByLabel('Name').fill('A new name');

  await page.getByRole('button', { name: 'Undo change channel' }).click();
  await expect(app.details.getByLabel('Name')).not.toHaveValue('A new name');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(app.title).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();

  // The name says what comes next, not what was undone first.
  await expect(page.getByRole('button', { name: 'Redo change title' })).toBeEnabled();
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(app.title).toHaveValue('First title');
  await expect(page.getByRole('button', { name: 'Redo change channel' })).toBeEnabled();
  await page.keyboard.press('ControlOrMeta+y');
  await expect(app.details.getByLabel('Name')).toHaveValue('A new name');
  await expect(page.getByRole('button', { name: 'Redo', exact: true })).toBeDisabled();
});

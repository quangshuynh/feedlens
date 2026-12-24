# Testing

| Command                      | What it checks                                                     |
| ---------------------------- | ------------------------------------------------------------------ |
| `npm run check`              | Types, lint, formatting and unit tests. Run it before every commit |
| `npm run test:watch`         | Unit tests again after every change                                |
| `npm run test:coverage`      | Unit tests with a coverage report in `coverage/`                   |
| `npm run test:e2e:chromium`  | End-to-end tests in Chromium                                       |
| `npm run test:e2e`           | End-to-end tests in Chromium, Firefox and WebKit                   |
| `npm run test:visual`        | Screenshots against saved ones                                     |
| `npm run test:visual:update` | Saves new screenshots                                              |

The browser tests need two things first:

```sh
npx playwright install chromium firefox webkit   # once
npm run build                                    # after every change to src
```

They run against the production build under `/feedlens/`, the same address structure as on GitHub Pages, so wrong
paths show up here first. Playwright starts and stops the server by itself.

On a busy computer, use fewer browsers at once, for example `npm run test:e2e -- --workers=2`.

## Unit tests

They stand next to the code as `*.test.ts` and run in jsdom. `src/core`, `src/media`, `src/storage` and
`src/state` have the most, because that is where mistakes would cost people their work. Some worth knowing:

- `src/youtube/layout.test.ts` compares the layout rules with the values measured on YouTube.
- `src/youtube/isolation.test.ts` makes sure the shell cannot style the simulation.
- `src/styles/tokens.test.ts` checks that grays are neutral and text has enough contrast.
- `src/samples/data/data.test.ts` checks that every sample has its image, channel and believable numbers.
- `src/storage/repository.test.ts` runs the same tests against IndexedDB and memory storage.
- `src/features/export/pictures.test.ts` checks how a missing picture in an exported image is recognized.
- `src/ui/focus.test.ts` checks where the keyboard goes when the control it was on disappears.

## End-to-end tests

They use FeedLens like a person would, through the names on the screen:

| File                    | Covers                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `onboarding.spec.ts`    | Front page, sample project, first project, returning to the last one               |
| `editing.spec.ts`       | Files, drop, paste, emoji, values that make no sense, variations, undo             |
| `titles.spec.ts`        | Where titles are cut off, also with emoji and very long words                      |
| `previews.spec.ts`      | Every page on desktop and phone in both themes, measured against YouTube's numbers |
| `surroundings.spec.ts`  | Feed list, collections, import from YouTube links with made-up answers             |
| `compare.spec.ts`       | All comparison views, blind test, lenses, contrast                                 |
| `export.spec.ts`        | Every export. Saved images are compared with what is on the screen                 |
| `projects.spec.ts`      | Refresh, leaving right after an edit, rename, copy, delete, project files          |
| `storage.spec.ts`       | Blocked storage, full disk, damaged records, missing images, two tabs              |
| `keyboard.spec.ts`      | The whole path without a mouse, shortcuts, focus after dialogs and after deleting  |
| `accessibility.spec.ts` | Automatic checks for WCAG 2.2 AA in both themes, visible focus                     |
| `responsive.spec.ts`    | Widths from 320 to 1920 pixels, low windows, touch, size of tap targets            |
| `deployment.spec.ts`    | Paths, security policy, icons, sharing image, licenses                             |
| `visual/`               | Screenshots of the shell and of every simulated page                               |

Every test also fails when the browser reports an error, when a file is missing or when the page contacts another
site. A test that causes an error on purpose has to say so with `watch.allow(...)`.

Requests to YouTube are always answered by the test. The real service is never part of a test run.

## Screenshots

`e2e/visual/` compares the shell and every simulated page with saved screenshots. Plain pictures stand in for the
sample artwork, so these images show the layout and stay small.

Text looks slightly different on every operating system. The repository only has the set for Linux, because that is
where CI compares it. On Windows or macOS, make a set of your own before you change something:

1. Run `npm run build` and `npm run test:visual:update` without your change.
2. Make the change, build again and run `npm run test:visual`.
3. Look at each difference in `test-results/`. Finding the ones you did not expect is the point of these tests.

When the new look is right, CI still fails, because the Linux set shows the old one. The run then offers new
screenshots as an artifact called `linux-screenshots`. Look at them, copy them to `e2e/__screenshots__/linux` and
commit them together with the change.

With [Docker](https://www.docker.com/), you can also make the Linux set on your own computer. The number behind
`playwright:v` has to be the version of `@playwright/test` in `package.json`:

```sh
docker run --rm -v "${PWD}:/repo" -v /repo/node_modules -w /repo mcr.microsoft.com/playwright:v1.65.2-noble sh -c "npm ci && npm run build && npm run test:visual:update"
```

## Checking by hand

Some things need a person:

- Compare the simulated pages with YouTube, as described in [YOUTUBE_LAYOUT.md](YOUTUBE_LAYOUT.md#checking-the-numbers-again).
- Try a real phone. Playwright imitates the size and touch of one, not its browser.
- Use a screen reader for a new dialog or control. Automatic checks find only part of the problems.
- Paste an exported image into another program.

# Rules for coding agents

A short version of what matters in this repository. People can start with [CONTRIBUTING.md](CONTRIBUTING.md), which
covers the same ground with more explanation.

FeedLens is a static React app that shows a YouTube thumbnail and title inside a simulated YouTube page. Everything runs
in the browser. [CONTEXT.md](CONTEXT.md) says who it is for and what the words in the code mean.

## Commands

```sh
npm ci                      # install
npm run dev                 # http://localhost:5173/feedlens/
npm run check               # types, lint, formatting, unit tests
npm run build               # writes dist/, which the browser tests use
npm run test:e2e:chromium   # end-to-end tests in one browser
npm run test:e2e            # in Chromium, Firefox and WebKit
npm run test:visual         # screenshots, see docs/TESTING.md first
```

## Before you call something done

1. `npm run check` passes.
2. After a change to `src`: `npm run build`, then the end-to-end specs for that part. Anything about exports, lenses or
   text measurement has to run in all three browsers.
3. You looked at it in a browser, in both themes, at 1440 and 390 pixels. Tests do not notice ugly.
4. The documents still tell the truth.

Report what you ran and what failed. Never describe a test as passed that you did not run.

## Where things are

| Path                         | What                                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core`                   | Types and rules. No React, no browser                                                                                                   |
| `src/state`                  | Stores, actions, autosave                                                                                                               |
| `src/youtube`                | The simulated pages                                                                                                                     |
| `src/features`, `src/ui`     | The FeedLens interface around them                                                                                                      |
| `src/samples`, `scripts/art` | Fictional videos, and the code that draws their thumbnails                                                                              |
| `e2e`                        | Browser tests, written in the words of the interface                                                                                    |
| `docs`                       | [Architecture](docs/ARCHITECTURE.md), [design](docs/DESIGN.md), [layout measurements](docs/YOUTUBE_LAYOUT.md), [tests](docs/TESTING.md) |

## Rules that are easy to break

- **Nothing leaves the browser.** No backend, analytics, trackers, API keys or requests to other hosts. The security
  policy in `vite.config.ts` allows two YouTube hosts for imports. Adding one is the maintainer's decision.
- **The shell and the simulation stay apart.** Code in `src/youtube` imports nothing from the shell, uses its own
  `--yt-*` tokens and must look like YouTube. FeedLens colors, fonts and spacing never reach it.
- **YouTube's numbers are measured, not guessed.** Do not adjust `src/youtube/layout.ts` by eye. Measure again, then
  change the code, its test and [YOUTUBE_LAYOUT.md](docs/YOUTUBE_LAYOUT.md) together.
- **Documents change only through `edit()`** in `src/state/studio.ts`, or undo and autosave miss it.
- **Slow work can outlive its project.** Whatever waits before it edits, such as decoding an image, runs inside
  `withImages()` or `holdProject()`. Otherwise it lands in the project that is open by then.
- **Shell grays are neutral, and amber means "yours" or "selected".** Colors come from `src/styles/tokens.css`.
- **No scores, rankings or predictions.** FeedLens helps people look. It never says which thumbnail is better.
- **Every control has a visible or spoken name** and works with the keyboard. Tests find controls by these names.
- **Interface text is short, plain American English** with curly apostrophes. An error says what happened and what to do.
- **Texts from files are shown as text**, never as HTML.
- **No real thumbnails, channels or logos.** Sample artwork is drawn by code.
- **A new dependency** needs a good reason, a permissive license and an entry in
  [ASSET_ATTRIBUTION.md](docs/ASSET_ATTRIBUTION.md).

## Traps

- The browser tests use `dist`. Build before you run them, and do not build while they run.
- Only Linux screenshots belong in the repository. Sets from other systems are ignored on purpose.
- File names that differ only in case break on Windows and macOS.
- Files with components may only export components. Put helpers and hooks next to them.
- jsdom has no layout. Test anything about size or position in Playwright.
- Browsers may draw an exported image before everything in it is ready. Read
  [how exports work](docs/ARCHITECTURE.md#exports) before you change them.

## Git

- Work on a branch. Pushing to `main` publishes the site, and only the maintainer merges pull requests.
- One topic per commit, with a subject such as "Keep hints from ending in a single word". Explain the reason in the body
  when it is not obvious.
- Use the author that Git is configured with. Add no co-author lines and no mention of the tool that wrote the change.
- Never commit secrets, `dist/`, test reports or personal files.

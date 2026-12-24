# Contributing

Thank you for helping. FeedLens is maintained by one person in their spare time, so answers can take a few days.

- [Ways to help](#ways-to-help)
- [Set up](#set-up)
- [Make a change](#make-a-change)
- [Conventions](#conventions)
- [Common tasks](#common-tasks)
- [What does not fit](#what-does-not-fit)

## Ways to help

- **Report a problem.** The [form](https://github.com/quangshuynh/feedlens/issues/new?template=bug_report.yml) asks for what is
  needed to find it. Do not report security problems there. See [SECURITY.md](SECURITY.md).
- **Suggest a feature.** The [form](https://github.com/quangshuynh/feedlens/issues/new?template=feature_request.yml) asks what you
  wanted to do first, and what you would add second.
- **Show how YouTube looks for you.** The home and subscriptions feeds need an account and were never measured. A screenshot with
  the width of your window and your browser's zoom level helps a lot. Remove anything personal first.
- **Fix or build something.** Small fixes can go straight to a pull request. For anything bigger, open an issue first, so nobody
  works on something that cannot be merged.

## Set up

You need [Node.js](https://nodejs.org/) 22 or newer. Version 24 is used for development and in CI.

```sh
git clone https://github.com/quangshuynh/feedlens.git
cd feedlens
npm ci
npm run dev
```

The app opens at <http://localhost:5173/feedlens/>. For the browser tests, install the browsers once with
`npx playwright install chromium firefox webkit`.

[CONTEXT.md](CONTEXT.md) explains the words used in the code, and [ARCHITECTURE.md](docs/ARCHITECTURE.md) how the parts fit together.

## Make a change

1. Create a branch from `main` and keep to one topic.
2. Add or change tests. For a bug, start with a test that fails because of it.
3. Run `npm run check`. It covers types, lint, formatting and unit tests.
4. Run `npm run build` and then `npm run test:e2e:chromium`. [TESTING.md](docs/TESTING.md) explains the browser tests.
5. Look at it in both themes, at about 1440 and 390 pixels, and use it once without a mouse.
6. Update the documents that your change makes wrong, and add a line to [CHANGELOG.md](CHANGELOG.md) if people will notice it.
7. Open a pull request that says what changed and why. Add pictures from before and after when something looks different.

CI repeats all checks. After a change to the look, it also needs new Linux screenshots. The failed run offers them for download, as
described in [TESTING.md](docs/TESTING.md#screenshots). Merging to `main` publishes the site.

## Conventions

**Code.** Prettier and ESLint settle most questions. Beyond that:

- Rules without a browser belong in `src/core`, as pure functions with tests next to them.
- Name things after what they mean to people, using the [words of the project](CONTEXT.md#words).
- A comment explains a reason, not what the next line does.
- Prefer a few clear lines over a new dependency. A new one needs a permissive license and an entry in
  [ASSET_ATTRIBUTION.md](docs/ASSET_ATTRIBUTION.md).

**Design.** Read the [principles](docs/DESIGN.md#principles) and the [rules for changes](docs/DESIGN.md#rules-for-changes). In short, the
thumbnail is the only colorful thing on the desk. The simulated pages follow YouTube and not FeedLens.

**Text.** Short and plain American English in sentence case. A button says what happens. An error says what went wrong and what to do
about it.

**Accessibility.** Everything works with the keyboard, has a name for screen readers and meets WCAG 2.2 AA.

**Commits.** One topic each, with a subject like "Add a lens for five tones". Give the reason in the body when it is not obvious.

## Common tasks

| Task                                | Where to start                                                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Add or change a competing video     | [Sample artwork](scripts/art/README.md#changing-or-adding-an-image) and `src/samples/data`                        |
| Add a lens                          | `src/media/lens.ts` for the math, `src/features/lens` for the menu. `e2e/export.spec.ts` compares it with exports |
| Correct a YouTube measurement       | [Checking the numbers again](docs/YOUTUBE_LAYOUT.md#checking-the-numbers-again)                                   |
| Change a color or size of the shell | `src/styles/tokens.css`. A test checks contrast and neutral grays                                                 |
| Change the logo or icons            | `src/brand`, then `node scripts/brand/generate.mjs`                                                               |
| Take the pictures for the documents | `npm run build`, then `npm run screenshots`                                                                       |

## What does not fit

- Ads, tracking, accounts that are required, or paid features
- Click predictions, scores and rankings of thumbnails
- Scraping, borrowed API keys or proxies run by someone else
- Real thumbnails, logos or channels in the samples
- Features that belong in an image editor or an all-in-one creator suite

By contributing you agree that your work is published under the [MIT license](LICENSE).

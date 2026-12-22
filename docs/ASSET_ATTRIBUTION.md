# Asset attribution

Who made what is inside FeedLens, and under which terms. The complete license texts of everything that is part of the published
app are in [`licenses.txt`](https://quangshuynh.github.io/feedlens/licenses.txt), which every build writes from scratch.

- [Made for FeedLens](#made-for-feedlens)
- [Typefaces](#typefaces)
- [Icons](#icons)
- [Libraries in the app](#libraries-in-the-app)
- [Tools for development](#tools-for-development)
- [Published research](#published-research)
- [YouTube](#youtube)

## Made for FeedLens

These are original and available under the [MIT license](../LICENSE), like the code.

| What                                                        | Where                               | How it was made                                       |
| ----------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------- |
| Logo, app icons, sharing image                              | `src/brand`, `public`, `docs/brand` | Drawn as shapes in code by `scripts/brand`            |
| 139 sample images: thumbnails, channel pictures and a still | `src/samples/art`                   | Rendered by [`scripts/art`](../scripts/art/README.md) |
| Sample titles, channels and numbers                         | `src/samples/data`                  | Written for FeedLens                                  |
| Screenshots of the app                                      | `docs/screenshots`                  | Taken from the app by `scripts/screenshots.mjs`       |

The sample artwork contains no photos, stock images, downloads or generated images from an AI model. It comes from a small 3D renderer
and drawing code in this repository. All channels, brands and people in it are fictional, and any likeness to a real channel is a
coincidence.

## Typefaces

Three typefaces are part of the app. All of them come from the [Fontsource](https://fontsource.org/) packages, version 5.3.1.

| Typeface         | Used for                        | Copyright                                                                                          | License |
| ---------------- | ------------------------------- | -------------------------------------------------------------------------------------------------- | ------- |
| Instrument Sans  | FeedLens itself and its logo    | 2022 The Instrument Sans Project Authors ([source](https://github.com/Instrument/instrument-sans)) | OFL-1.1 |
| Roboto           | The simulated pages             | 2011 The Roboto Project Authors ([source](https://github.com/googlefonts/roboto-classic))          | OFL-1.1 |
| Roboto Condensed | Headings on the simulated pages | 2011 Google Inc.                                                                                   | OFL-1.1 |

Five more were used to letter the sample artwork. They are only needed to draw it again and are not part of the app.

| Typeface         | Copyright                                                                                                                                         | License    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Anton            | 2020 The Anton Project Authors ([source](https://github.com/googlefonts/AntonFont))                                                               | OFL-1.1    |
| Archivo          | 2020 The Archivo Project Authors ([source](https://github.com/Omnibus-Type/Archivo))                                                              | OFL-1.1    |
| Bebas Neue       | 2019 The Bebas Neue Project Authors ([source](https://github.com/dharmatype/Bebas-Neue))                                                          | OFL-1.1    |
| Permanent Marker | 2010 Font Diner, Inc.                                                                                                                             | Apache-2.0 |
| Playfair Display | 2017 The Playfair Display Project Authors, with Reserved Font Name "Playfair Display" ([source](https://github.com/clauseggers/Playfair-Display)) | OFL-1.1    |

Two images, `technology/terminal-habits` and `uploads/typewriter`, were lettered with the monospace font of the computer that drew them.

## Icons

Icons come from [Lucide](https://lucide.dev/) 1.89.0, copyright Lucide Icons and Contributors, under the ISC license. Some Lucide icons are
derived from Feather by Cole Bemis, under the MIT license. A few small marks on the simulated pages, such as the verified sign, were
drawn for FeedLens.

## Libraries in the app

| Library                                                                            | Version              | License |
| ---------------------------------------------------------------------------------- | -------------------- | ------- |
| [React](https://react.dev/) and React DOM                                          | 19.3.1               | MIT     |
| [Zustand](https://zustand.docs.pmnd.rs/), state                                    | 5.1.0                | MIT     |
| [Radix UI](https://www.radix-ui.com/), behavior of dialogs, menus and sliders      | 1.8.4                | MIT     |
| [dnd kit](https://dndkit.com/), dragging: core, sortable, utilities                | 6.3.1, 10.0.0, 3.2.2 | MIT     |
| [idb](https://github.com/jakearchibald/idb), IndexedDB with promises               | 8.0.4                | ISC     |
| [modern-screenshot](https://github.com/qq15725/modern-screenshot), pages as images | 4.7.0                | MIT     |

These bring smaller packages of their own. All of them use the MIT, ISC or 0BSD license, and `licenses.txt` lists each one.

## Tools for development

They build and test FeedLens and are not part of what visitors receive.

| License    | Tools                                                                                                                                                                                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MIT        | [Vite](https://vite.dev/) and its React plugin, [Vitest](https://vitest.dev/), [Testing Library](https://testing-library.com/), [jsdom](https://github.com/jsdom/jsdom), [ESLint](https://eslint.org/) and its plugins, [typescript-eslint](https://typescript-eslint.io/), [Prettier](https://prettier.io/), globals, type packages |
| Apache-2.0 | [TypeScript](https://www.typescriptlang.org/), [Playwright](https://playwright.dev/), [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB)                                                                                                                                                                                  |
| MPL-2.0    | [axe-core for Playwright](https://github.com/dequelabs/axe-core-npm)                                                                                                                                                                                                                                                                 |

## Published research

The color vision lenses use the matrices from Gustavo M. Machado, Manuel M. Oliveira and Leandro A. F. Fernandes, "A
Physiologically-based Model for Simulation of Color Vision Deficiency", IEEE Transactions on Visualization and Computer Graphics
15 (6), 2009.

The contrast ratio follows the definition in the [Web Content Accessibility Guidelines](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio).

## YouTube

The simulated pages were written from scratch after measuring public YouTube pages. They contain no code, images, icons or logo from
YouTube. Thumbnails that you import from a link belong to their creators. They are stored in your browser for your comparison, and you
decide whether to share an image that shows them.

YouTube is a trademark of Google LLC. FeedLens is not affiliated with or endorsed by YouTube or Google.

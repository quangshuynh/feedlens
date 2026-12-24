# Architecture

FeedLens is a static web app. Everything happens in the browser: there is no backend, no account and no
API key. This page explains how the parts fit together and why they were built this way.

- [Overview](#overview)
- [Folders](#folders)
- [Data model](#data-model)
- [State and undo](#state-and-undo)
- [Storage](#storage)
- [Images](#images)
- [The YouTube simulation](#the-youtube-simulation)
- [Lenses](#lenses)
- [Exports](#exports)
- [Importing public videos](#importing-public-videos)
- [Pages and addresses](#pages-and-addresses)
- [Keyboard focus](#keyboard-focus)
- [Build and deployment](#build-and-deployment)
- [Decisions](#decisions)

## Overview

```
 features/   screens and dialogs                        app/   routing, notices, error screen
     │                    │                               │
     │                    ▼                               │
     │               youtube/   simulated pages, knows    │
     │                          nothing about FeedLens    │
     ▼                                                    ▼
   state/   open project, undo, lists, preferences, autosave
     │
     ├──────────► media/     image decoding, lenses, import from YouTube
     ├──────────► storage/   IndexedDB, or memory when it is blocked
     ▼
   core/      types and rules without a browser or React
```

A change takes this path: a control calls an action in `state/`, the action runs a pure function from `core/`
on the project, the store records an undo step, React redraws, and half a second later autosave writes the
project.

## Folders

| Folder         | Contents                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------- |
| `src/core`     | Domain types, formatting, checks, feed order, undo history, project files. No React, no DOM |
| `src/storage`  | One `Repository` interface with an IndexedDB and an in-memory version                       |
| `src/media`    | Reading image files, inspection lenses, public video details                                |
| `src/state`    | Zustand stores and the actions that change them, autosave, image addresses                  |
| `src/youtube`  | The simulated pages: layout rules, desktop, mobile, single cards                            |
| `src/ui`       | Shared controls of the FeedLens shell, built on Radix where behavior is hard to get right   |
| `src/brand`    | Logo shapes                                                                                 |
| `src/styles`   | Design tokens and base styles                                                               |
| `src/features` | `workspace`, `compare`, `lens`, `title`, `export`, `projects` and `site`                    |
| `src/samples`  | Fictional videos, channels and artwork                                                      |
| `src/app`      | Root component, hash router, notices, error boundary, page titles, links                    |
| `e2e`          | Playwright tests. See [TESTING.md](TESTING.md)                                              |
| `scripts`      | Generators for the sample artwork, the brand files and the screenshots in the documents     |

ESLint enforces two borders. `src/core` may not import React, state or UI. `src/youtube` may not import
anything from the shell, so FeedLens styles cannot leak into a simulated page.

## Data model

Defined in [`src/core/types.ts`](../src/core/types.ts):

- A **project** has a document, a view and lab settings.
- The **document** is everything undo applies to: your channel, the numbers of your video, the variations and
  two video lists. One list has competing videos and the other your earlier uploads for the channel page.
- A **variation** is one thumbnail with one title.
- A **video list** has the other videos plus the position of yours. Your video is not an entry in it, so it
  cannot be deleted or duplicated by accident.
- The **view** is how you look at the project: page, device, width, YouTube theme. It is saved but not part of
  undo, because looking around is not an edit.

Images are never inside a project. An `ImageRef` is either `asset:<id>` for an uploaded image or
`sample:<key>` for bundled art. That keeps snapshots small and makes copying a project instant.

Everything read from outside, such as a project file or an old record, goes through
[`normalize.ts`](../src/core/normalize.ts). It repairs what it can and rejects the rest with a clear message.

## State and undo

Small Zustand stores hold the open project (`studio`), the lists of projects and collections (`library`),
preferences, the lens, the addresses of loaded images, and notices. Which panels and dialogs are open lives in
`features/workspace/session.ts`.

`edit(label, recipe, mergeKey)` is the only way to change a document. It keeps the previous document as an
undo step, up to 100. Documents share the parts that did not change, so a step costs little. Quick edits with
the same merge key, such as typing in one field, become one step. A step also remembers which variation was open, so
undo shows the one it changes.

Preparing a large image takes seconds, long enough to open another project. Actions that wait before they edit
therefore run inside `holdProject()`, and `openProject()` lets them finish first. Without that, a thumbnail would land
in whichever project is open by then. A notice explains a wait that people can notice.

## Storage

`openRepository()` opens the IndexedDB database `feedlens`, which has four stores: `projects`, `collections`,
`assets` and `meta`. When the browser blocks it or does not answer within ten seconds, the app continues in
memory and says clearly that work will be lost.

- **Autosave** writes 500 ms after the last change, when the page is hidden or about to close, and when you leave a
  project. Writes wait for each other, so an older copy never comes last.
- **A failed write** turns "Saved" into "Not saved" and leads to the export dialog. The project stays in memory, even
  when you open another one, and the next save tries again. The browser asks before it closes a page with such work.
- **Tabs** tell each other about saves and deletions. A tab without unsaved changes takes over the newer version of its
  project, or closes a project that was deleted elsewhere.
- **Images** have a hash of their contents as id, so the same file is stored once. Deleting a project or a collection
  also removes the images that nothing else uses, except those that undo can bring back. Leftovers go at the next start,
  once they are an hour old and if FeedLens is open in no other tab. A lock that all tabs share tells whether it is.
- **Damaged records** are set aside and reported. The other projects stay usable.

## Images

[`ingest.ts`](../src/media/ingest.ts) checks a file before anything else sees it:

1. It reads the first bytes to find the real type. Names and reported types can be wrong.
2. It refuses files over 100 MB and images over 100 megapixels, because they can crash a tab.
3. It decodes the image, which also applies the rotation stored by cameras.
4. It stores a smaller copy when the image is wider than 1920 pixels or larger than 1.5 MB, as WebP where the
   browser can write it. Anything else is stored as it is.

The details panel shows the numbers of the original file.

Images inside a project file have to open and stay below the same number of megapixels, or they count as missing. They
get a new id from their contents. Otherwise a file could name the id of an image from another project and replace it.

## The YouTube simulation

YouTube arranges its pages with media queries that react to the real window. FeedLens has to show a 2560 pixel
wide window inside a small canvas, so media queries cannot work. Instead,
[`layout.ts`](../src/youtube/layout.ts) computes the same results from a width. The page is drawn at its natural
size and then scaled with a CSS transform.

- `Simulation` draws a whole page, and `VideoCard` a single video as it looks on that page.
- Everything starts from `all: initial` and uses its own `--yt-*` tokens.
- Marks around your video are an overlay from the shell, placed above the page.
- To find out where a title is cut off, the whole title is laid out with the typeface and width of each page. The
  browser breaks the lines, and characters are taken from the last visible one until the ellipsis fits.

The measured rules and their limits are in [YOUTUBE_LAYOUT.md](YOUTUBE_LAYOUT.md).

## Lenses

Each lens exists twice, with one shared definition in [`lens.ts`](../src/media/lens.ts). The live preview uses
an SVG filter, which is fast. Exports apply the same matrices to the finished pixels, because browsers do not
draw SVG filters reliably into images. The end-to-end tests compare both results.

A filter sees a translucent gray as pure black or white with some transparency. Every filtered part of a simulated
page therefore has an opaque background, or its gray buttons would keep their old brightness.

Grayscale and color vision matrices are applied to linear light. The color vision matrices are from Machado,
Oliveira and Fernandes, "A Physiologically-based Model for Simulation of Color Vision Deficiency" (2009).

## Exports

`renderImage()` turns a part of the page into an image. `modern-screenshot` copies the elements with their styles,
fonts and pictures into one SVG image, and [`draw.ts`](../src/features/export/draw.ts) draws that on a canvas. Browsers
treat such an image differently from a page, so several things needed care:

- **Fonts** are embedded, or the image falls back to the system font.
- **Styles** are copied by comparing each element with the browser's defaults. Firefox reports wrong defaults
  until a helper frame has loaded, so the capture waits for it.
- **Long titles** need three CSS properties to end with an ellipsis. Each browser loses or changes a different one
  while styles are copied, so the copy gets all three again.
- **Pictures** are halved until they are less than twice as large as drawn. Firefox and Safari skip pixels when they
  reduce one inside an SVG, which made small thumbnails grainy.
- **Completeness** is checked. Browsers may draw such a copy before everything in it is ready. WebKit left out
  thumbnails, and Chromium sometimes a line of text. FeedLens looks for every thumbnail and every line that should
  be in view, and draws again until they are there.
- **Size** is limited to what the browser can draw: 16 megapixels in Safari on phones and tablets, and 100 elsewhere.
  The dialog shows the size before you save.

Cards, side by side images and feedback sheets are React components in
[`compositions.tsx`](../src/features/export/compositions.tsx). The preview in the dialog is the very element that becomes
the image. Opened from Compare, the dialog follows the settings there, such as hidden titles. Opened from the preview, it
shows the variations as they are.

## Importing public videos

YouTube's oEmbed endpoint returns the title and channel name of a public video without a key and allows
requests from other sites. The thumbnail comes from YouTube's image server, which allows them too. This is an
official, documented interface, so no proxy, scraping or API key is involved.

oEmbed has no views, length or age. FeedLens fills in neutral numbers and asks the creator to check them. Adding a
video by hand always works, also when YouTube cannot be reached.

## Pages and addresses

GitHub Pages serves files and cannot answer for addresses such as `/feedlens/projects`. A refresh there would end
on a 404 page. So FeedLens uses the part after `#`:

| Address                           | Page                                 |
| --------------------------------- | ------------------------------------ |
| (nothing)                         | Your last project, or the front page |
| `#/home`                          | Front page                           |
| `#/studio/<id>`                   | Preview                              |
| `#/studio/<id>/compare`           | Compare                              |
| `#/projects`                      | Projects                             |
| `#/guide`, `#/about`, `#/privacy` | Reading pages                        |

Changing the page sets the title, scrolls up, moves the focus and announces the new page to screen readers.

## Keyboard focus

When the control that has the focus goes away, browsers start again at the top of the page. After deleting a video with
the keyboard, people would have to find their way back to the list. [`focus.ts`](../src/ui/focus.ts) notices when that
happens and moves on to the nearest control, if possible the same button in the next row.

Dialogs open from shortcuts, menus and pasted links, not only from buttons. Each one remembers where the focus was and
gives it back there when it closes.

## Build and deployment

`npm run build` checks types and writes `dist/`, with every path below `/feedlens/`. Only on Vercel, which serves the
app from the root of its address, do the paths start at `/`. A small Vite plugin adds a Content Security Policy to the
page, because GitHub Pages cannot send headers. It allows two other hosts, both only for importing: `www.youtube.com`
and `i.ytimg.com`. The build also writes `licenses.txt` with the licenses of everything that is bundled.

Two workflows run on GitHub Actions:

- [`ci.yml`](../.github/workflows/ci.yml) checks formatting, lint, types, unit tests and the build, and runs the
  end-to-end and screenshot tests. A new pull request is tested in Chromium, Firefox and WebKit, and later pushes to
  it in Chromium. Changes to documents alone start nothing.
- [`deploy.yml`](../.github/workflows/deploy.yml) repeats all of it on `main`, in every browser, and then publishes to
  GitHub Pages.

## Decisions

| Decision                                      | Reason                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| No backend                                    | Nothing to pay for, nothing to leak. Sharing works with images and project files                     |
| Hash addresses                                | They survive a refresh on GitHub Pages without a fake 404 page                                       |
| Zustand instead of Redux or context           | Small, works outside React, and components redraw only for what they read                            |
| Radix for dialogs, menus and sliders          | Focus, keyboard and screen reader behavior is hard to get right. The look is entirely FeedLens's own |
| CSS modules and custom properties             | No runtime cost, and the simulation can be sealed off from the shell                                 |
| Snapshots for undo                            | Simple to reason about. Shared structure keeps them cheap                                            |
| One JavaScript file                           | GitHub Pages removes old files on every deployment. An open tab could miss a part it loads later     |
| Original sample artwork made with code        | Realistic competing videos without anyone's copyrighted thumbnails                                   |
| TypeScript 6.0 instead of 7                   | The lint rules that read types do not support 7 yet                                                  |
| `@dnd-kit/core` 6 instead of `@dnd-kit/react` | The newer package had no stable release when this was built                                          |

# Design

FeedLens is a proofing desk: a quiet, neutral place to look at a thumbnail and decide. This page explains
the ideas behind the interface, the references that shaped it and the rules to follow when you change it.

- [Principles](#principles)
- [References](#references)
- [Color](#color)
- [Type, space and shape](#type-space-and-shape)
- [Components](#components)
- [The workspace](#the-workspace)
- [Two interfaces, kept apart](#two-interfaces-kept-apart)
- [Logo](#logo)
- [Refinement passes](#refinement-passes)
- [Rules for changes](#rules-for-changes)

## Principles

1. **The thumbnail is the only colorful thing on the desk.** Color next to an image changes how the image
   looks. Every surface of FeedLens is a true gray, with equal parts of red, green and blue.
2. **The page being judged is the centerpiece.** Tools stand at the edges, stay small and can be hidden.
3. **One color, one meaning.** Amber says "yours" or "selected". It never decorates.
4. **Lines before boxes.** Hairlines and steps of gray separate areas. Only things that float have a shadow.
5. **Say it plainly.** Controls are named after what they do. The interface explains, and never sells.

## References

[Frame.io](https://frame.io/) is the primary reference. It is a review tool for video, so it solves a very
similar problem: many controls around one piece of media that has to stay in focus. The product pages for
[review and approval](https://frame.io/features/review-and-approval) and
[file management](https://frame.io/features/file-management) were studied, together with the
[Frame.io style on Refero](https://styles.refero.design/style/30c3aa18-4323-4448-8ddd-3ca933fe5780).

| Seen in Frame.io                                   | In FeedLens                                                                         |
| -------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A narrow icon rail and a sidebar of assets         | A rail for projects, and the feed list with a small thumbnail for every video       |
| A large viewer with almost nothing around it       | The simulated page on a plain stage. It takes all the space the panels leave        |
| A compact toolbar and popovers for settings        | One 48 pixel toolbar. Width, lens and zoom open in popovers                         |
| An inspector on the right that can be closed       | The details panel, which can be closed and resized like the feed list               |
| Version stacks                                     | The strip of variations below the stage                                             |
| Selected media gets an outline in the accent color | Selected media gets amber corner marks, like the frame in a viewfinder              |
| One accent color on near-achromatic surfaces       | Amber on true grays                                                                 |
| Hairline borders and hardly any shadow             | The same, with shadows only on menus, dialogs and dragged items                     |
| Comments with a frame reference                    | A feedback sheet with lettered versions, because FeedLens has no accounts or server |

What FeedLens leaves out on purpose: Frame.io's violet-tinted blacks, its blue accent, gradients and glow,
capital letter labels, pill-shaped buttons and very large headlines. A tint is fine for a video tool with a
brand to show. It is not fine next to a thumbnail whose colors are being judged. The logo, icons, typeface
and texts of FeedLens are its own.

Three more styles on Refero helped with single questions:

- [Vimeo](https://styles.refero.design/style/be6c7488-9cea-43db-bb28-2606f53ade14): color marks actions and
  active states, and nothing else.
- [Shade](https://styles.refero.design/style/e549766e-b8b1-48a2-bd72-8cc04e9e4e9d): a thin line below the
  active tab is enough, and media needs no border.
- [Linear](https://styles.refero.design/style/90ce5883-bb24-4466-93f7-801cd617b0d1): hairlines and stepped
  surfaces give depth without shadows, and few radii go a long way.

Only public pages were used. No images, code or texts were copied from any of them.

## Color

The tokens are in [`src/styles/tokens.css`](../src/styles/tokens.css).

| Token         | Dark      | Light     | Used for                          |
| ------------- | --------- | --------- | --------------------------------- |
| `--fl-rail`   | `#171717` | `#ebebeb` | The rail                          |
| `--fl-panel`  | `#1f1f1f` | `#f7f7f7` | Panels, header, toolbar           |
| `--fl-float`  | `#292929` | `#ffffff` | Menus, popovers and dialogs       |
| `--fl-stage`  | `#3d3d3d` | `#c9c9c9` | The desk under the simulated page |
| `--fl-line`   | `#323232` | `#dbdbdb` | Hairlines                         |
| `--fl-text`   | `#efefef` | `#1a1a1a` | Text                              |
| `--fl-accent` | `#e8a33d` | `#b36b00` | "Yours" and "selected"            |
| `--fl-danger` | `#d9503f` | `#c23a2a` | Errors and deleting               |

**The stage is a middle gray in both themes.** YouTube's pages are white or nearly black. On a dark desk
the dark page would melt into the background, and on a light desk the white one would. A middle gray keeps
both visible as a sheet with edges. It is also what photographers and printers use to judge color.

**Amber was chosen because it is rare in the interface it surrounds.** Red belongs to YouTube, and blue is
the default of most tools. The corner marks over the simulated page use a darker amber on YouTube's light
theme and a lighter one on the dark theme, so they stay visible on both.

[`tokens.test.ts`](../src/styles/tokens.test.ts) fails when a gray gets a tint or when text drops below a
contrast of 4.5 to 1.

## Type, space and shape

- **Instrument Sans** is the only typeface of the shell. It has open shapes that stay readable at 12 and 13
  pixels, and enough character to carry headings without a second family. Text is 13 pixels in the workspace
  and 15 on reading pages. Headings are sentence case and modest in size.
- **Space** mostly follows steps of four pixels. Controls are 32 pixels high, and 40 on touch screens.
- **Corners** grow with the size of the thing: 4 pixels for small parts, 6 for buttons and fields, 8 for menus,
  10 for dialogs. The thumbnails you are judging have square corners in the shell, so nothing of them is hidden.
- **Motion** answers an action and takes 120 to 180 milliseconds. With reduced motion turned on, there is
  none.
- **Icons** are from Lucide, mostly 16 to 18 pixels, with thin and even lines. Buttons that show only an icon
  have a tooltip and an accessible name.

## Components

The shell is built from a small set of parts in [`src/ui`](../src/ui). Use one of them before you write another
control. They bring the look, the keyboard and the names for screen readers with them.

| Component                              | Use it for                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------ |
| `Button`, `ButtonLink`                 | An action, or a link that looks like one. `primary` marks the main action of a view        |
| `IconButton`                           | An action whose icon is enough. The label becomes its name and its tooltip                 |
| `Segmented`                            | One choice out of a few that are all worth seeing, such as Desktop and Phone               |
| `Menu`                                 | Actions, or a longer list to choose from                                                   |
| `Switch`, `Slider`                     | Something on or off, and a value that is found by looking                                  |
| `Field` with `TextInput` or `TextArea` | Text, with its label, a hint and an error                                                  |
| `ParsedField`                          | Values with a notation of their own, such as `12:34` or `1.2M`                             |
| `RenameField`                          | A name that is changed in its place. Escape keeps the old one                              |
| `Popover`                              | Settings that belong to one button in the toolbar                                          |
| `Dialog`, `ConfirmHost`                | A task that needs attention, and a question before something is lost                       |
| `Drawer`                               | A side panel in windows without room for it                                                |
| `Section`                              | Groups in the details panel. They can be closed, and stay that way                         |
| `Resizer`                              | The edge of a panel. It can be dragged, moved with arrow keys, or reset by double-clicking |
| `ScrollRow`                            | A toolbar that may be wider than the window. Its edge fades where it goes on               |
| `Scaled`                               | A simulated page in a smaller size, with its layout untouched                              |
| `Brackets`                             | The corner marks for "yours" and "selected", and nothing else                              |
| `Tooltip`, `Kbd`, `Spinner`            | Names of icons, keys as they are called on this keyboard, and waiting                      |

## The workspace

```
┌────┬──────────────────────────────────────────────────────────────┐
│    │ Project name   Saved      Preview  Compare        Undo Export │
│ P  ├───────────┬──────────────────────────────────┬───────────────┤
│ r  │ Feed      │ Page  Device  Width  Theme  Lens │ Details       │
│ o  │           ├──────────────────────────────────┤               │
│ j  │ 1 ▭ Title │                                  │  ▭ Thumbnail  │
│ e  │ 2 ▭ Yours │     The simulated page, on a     │  Title        │
│ c  │ 3 ▭ Title │     middle gray stage            │  Length, views│
│ t  │ 4 ▭ Title │                                  │  Channel      │
│ s  │           ├──────────────────────────────────┤               │
│    │           │ ▭ A   ▭ B   ▭ C   + Add          │               │
└────┴───────────┴──────────────────────────────────┴───────────────┘
```

- **Wide windows** show everything. Both side panels can be resized and hidden.
- **Smaller windows and tablets held sideways** keep the stage and the details. The feed list slides over the
  stage when it is needed.
- **Tablets held upright** give the preview the full width and put the details below it.
- **Phones** show one thing at a time, with tabs for Edit, Preview, Feed and Compare at the bottom.
- **Low windows**, such as a phone held sideways, scroll as a whole, so the preview keeps a useful height.

**Corner marks** are the signature of FeedLens. They come from the frame lines of a viewfinder and always
mean the same: this one is yours. They appear on your video in the feed, on the selected variation, on the
current project and in the logo.

The front page follows the same idea. It has no illustration of the product. The working simulation is the
first thing on it.

## Two interfaces, kept apart

The simulated pages must look like YouTube, not like FeedLens. So the two never share styles:

- Everything in `src/youtube/` starts from `all: initial`. No color, font or size of the shell gets in.
- The simulation has its own tokens, `--yt-*`, and its own typeface.
- ESLint rejects imports from the shell into `src/youtube/`, and a test makes sure that neither side uses the
  tokens of the other.
- The themes are separate settings. You can look at YouTube's light theme from a dark workspace.

[How FeedLens rebuilds YouTube's pages](YOUTUBE_LAYOUT.md) has the measurements.

## Logo

Eight concepts were drawn and compared at 16 to 96 pixels on dark and light:

![Eight logo concepts on dark and light: grid with brackets, F made of tiles, F from brackets, viewfinder with a tile, stacked cards in a frame, loupe on a row, F corner with a feed tile, and split compare](brand/concepts.png)

"F corner + feed" won. One corner of a viewfinder forms the letter F together with a video tile, so it says
frame, feed and the initial at once. It has only two shapes and stays clear at 16 pixels. The tiled versions
turned to dots at that size. The full viewfinder looks like every screenshot tool, and the loupe like a
search field.

| File                                                                                                        | For                                   |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| [`docs/brand/logo-light.svg`](brand/logo-light.svg), [`logo-dark.svg`](brand/logo-dark.svg)                 | Logo with the name                    |
| [`docs/brand/logomark-light.svg`](brand/logomark-light.svg), [`logomark-dark.svg`](brand/logomark-dark.svg) | The mark alone                        |
| `public/favicon.svg`, `favicon-48.png`, `apple-touch-icon.png`                                              | Browser tabs and home screens         |
| `public/social.png`                                                                                         | The image shown when a link is shared |

"Light" and "dark" name the background the file is made for. `node scripts/brand/generate.mjs` writes all of
them from the shapes the app uses, so they cannot drift apart.

## Refinement passes

The interface went through several rounds of screenshots from a real browser: 35 views at widths of 390, 820, 1024,
1280, 1440 and 1920 pixels, in both themes. Each round looked at hierarchy, use of space, consistency, neutral color
and whether everything fits. These were the main findings:

| What the screenshots showed                                                                  | What changed                                                                                         |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| On a laptop, the lens menu covered the very video it was meant to judge                      | It opens beside the preview, over the details panel                                                  |
| On an upright tablet, the page shrank to 27% in the middle of a half-empty stage             | The details moved below the stage, and the page got the full width                                   |
| Toolbars on phones were cut off, and nothing said that they scroll                           | The most used tools come first, and the edge fades where a row goes on                               |
| Comparing on a tablet showed one card in each row                                            | Two cards share a row                                                                                |
| Through a lens, the gray buttons of the simulated page kept their old brightness             | Filtered parts have an opaque background                                                             |
| Some exported images lacked thumbnails or titles                                             | Every export is compared with the page and drawn again until it is complete                          |
| Small thumbnails in images saved from Firefox and Safari were grainy                         | They are made smaller in steps before they go into the image                                         |
| On a phone held sideways, toolbars left almost no room for the preview                       | The workspace scrolls as a whole, and the preview keeps its height                                   |
| Next to screenshots of YouTube, channel tabs, the filter icon and phone menus were a bit off | They were corrected. [What still differs](YOUTUBE_LAYOUT.md#compared-with-screenshots) is documented |
| Rounded corners in the details panel hid the corners of the thumbnail                        | Square corners                                                                                       |

The result is kept by [screenshot tests](TESTING.md#screenshots), which fail when a badge moves by a pixel or a gray
changes slightly.

## Rules for changes

- Use a token instead of a new color, size or duration. If a token is missing, add it to both themes.
- Do not give a gray a tint. The tests will tell you.
- Use amber only for "yours" and "selected". Use the neutral primary button for the main action.
- Prefer a hairline or a step of gray to a box inside a box.
- Write labels in sentence case, and name a button after its result.
- Check every change in both FeedLens themes, both YouTube themes, and at 390, 1024 and 1440 pixels.
- Never style anything inside `.yt` from the shell.

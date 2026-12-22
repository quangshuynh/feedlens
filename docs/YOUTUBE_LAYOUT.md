# How FeedLens rebuilds YouTube's pages

FeedLens does not show YouTube. It draws its own version of eight YouTube layouts from measurements
of the live site. This page says how close they are, where they differ and which numbers they use.

- [What can differ from what you see](#what-can-differ-from-what-you-see)
- [How the pages were measured](#how-the-pages-were-measured)
- [Compared with screenshots](#compared-with-screenshots)
- [Desktop](#desktop)
- [Phone](#phone)
- [Titles in Hebrew and Arabic](#titles-in-hebrew-and-arabic)
- [What was estimated](#what-was-estimated)
- [YouTube's own limits for thumbnails and titles](#youtubes-own-limits-for-thumbnails-and-titles)
- [Checking the numbers again](#checking-the-numbers-again)

## What can differ from what you see

- **YouTube is not the same for everyone.** Layout, spacing and text differ between accounts,
  devices, regions and experiments, and they change often. The numbers here are from December 2026.
- **Pages that need an account were not measured.** That affects the home page and the subscriptions
  feed. See [what was estimated](#what-was-estimated).
- **Some things are left out.** Ads, Shorts, playlists, live streams, mixes and channel banners take
  up room in a real feed. FeedLens only places ordinary videos.
- **The simulated interface is in English.** For someone who uses YouTube in Hebrew or Arabic, the
  whole page is mirrored.
- **Phone pages follow the website in a phone browser.** The YouTube app has a different layout.
- **Titles can break one word earlier or later.** Your browser's text engine does the wrapping, and
  engines differ slightly. FeedLens ships the same typeface YouTube uses, so the difference is small.
- **Some parts are stand-ins.** YouTube's logo and icons are not copied. A red play tile with the
  word "Preview" takes the place of the logo. The icons come from Lucide, an open source set, apart
  from a few small marks drawn for FeedLens. YouTube's condensed heading typeface is replaced with
  Roboto Condensed.

## How the pages were measured

The pages were opened in a Chromium browser on Windows, signed out, on December 8 and 22, 2026.
Sizes were read from the rendered page at window widths between 791 and 3200 pixels on desktop, and
at 375 and 390 pixels on the phone website.

Desktop windows on Windows have a 15 pixel scrollbar. The measurements include it, so "window width"
below means the whole window and the page is 15 pixels narrower.

| Simulated page   | Desktop                               | Phone                             |
| ---------------- | ------------------------------------- | --------------------------------- |
| Home             | Measured on a page with the same grid | Combined from measured parts      |
| Search results   | Measured                              | Measured                          |
| Suggested videos | Measured on a watch page              | Measured on a watch page          |
| Channel videos   | Measured, shown without a banner      | Measured, shown without a banner  |
| Subscriptions    | Not measured, uses the home grid      | Not measured, uses the phone feed |

YouTube's home page is empty for people who are signed out. The same grid appears on public
destination pages such as Live, so it was measured there.

The rules below are written as plain functions in [`src/youtube/layout.ts`](../src/youtube/layout.ts).
[`src/youtube/layout.test.ts`](../src/youtube/layout.test.ts) checks them against the measured
values, and the end-to-end tests measure the finished pages in a browser.

## Compared with screenshots

On December 22, 2026, the finished pages were laid next to screenshots of YouTube at 1440 × 900 and
390 × 844 pixels: search results, a watch page and a channel's Videos tab. Desktop pages were compared
in both themes, phone pages in the light one and search results also in the dark one. Positions,
thumbnail sizes, corners, text sizes and colors agree within a pixel or two, apart from these
differences:

| Where                 | YouTube                                                                                       | FeedLens                                                          |
| --------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Search results        | Labels such as New and 4K, products, summaries and chapters. Some descriptions take two lines | Left out. Descriptions take one line                              |
| Search on phones      | Such labels take a line, which moves the next video 21 pixels down                            | Left out, so the next video starts higher                         |
| Channel page          | Many channels have a banner and links above the tabs                                          | Left out. In the example, videos start about 180 pixels higher    |
| Top bar and menu      | Seen signed out, with a button to sign in                                                     | The signed-in version, which was [estimated](#what-was-estimated) |
| Icons and headings    | Its own icons and its own condensed typeface                                                  | Similar ones, so shapes and widths differ slightly                |
| Player on watch pages | More buttons, chapters in the progress bar                                                    | Only the main buttons                                             |

Two more things depend on the viewer's device:

- **Scrollbars.** FeedLens reserves 15 pixels for a scrollbar, like browsers on Windows. Where
  scrollbars float above the page, as on most Macs and tablets, the page is that much wider. At 1440
  pixels, a suggested thumbnail is then 248 pixels wide instead of 242.
- **Typeface on phones.** The phone website uses Roboto when the phone has it, which is the case on
  Android. The reference screenshots were taken on Windows and show Arial instead. An iPhone probably
  shows a similar typeface, and titles can wrap differently there. FeedLens always uses Roboto.

## Desktop

### Shared parts

| Part                | Light     | Dark      |
| ------------------- | --------- | --------- |
| Page                | `#ffffff` | `#0f0f0f` |
| Titles              | `#0f0f0f` | `#f1f1f1` |
| Channel and details | `#606060` | `#aaaaaa` |

- Typeface: Roboto, then Arial. Channel names and watch page titles use a condensed typeface of
  YouTube's own.
- The bar at the top is 56 pixels high. At a window width of 1440, the search box is 536 × 40 pixels
  with a 64 pixel button, and the microphone button is a 40 pixel circle.
- The menu on the left is 240 pixels wide from a window width of 1313 pixels. Below that it shrinks
  to 72 pixels, and somewhere between 807 and 791 pixels it disappears. FeedLens removes it below 792.
- The video length sits on black at 60% opacity, in white 12 pixel medium type, with 4 pixel rounded
  corners. It is 8 pixels from the corner of the thumbnail, and 4 pixels in the suggested videos.
- View counts are cut, not rounded: 9,190 views read as "9.1K". Ages are short: "11h ago", "3d ago",
  "2w ago", "9mo ago". Weeks start after 13 days.

### Home and subscriptions

The space for videos is the page without the menu and without 24 pixels on each side. Videos have 16
pixels between them and 32 pixels between rows. YouTube fits as many columns as it can while each is
at least 264 pixels wide, up to 3 columns in windows up to 1920 pixels and up to 4 in wider ones. No
video gets wider than 700 pixels.

| Window | Columns | Video width | Window | Columns | Video width |
| -----: | ------: | ----------: | -----: | ------: | ----------: |
|    791 |       2 |         356 |   1366 |       3 |       343.7 |
|    807 |       2 |         328 |   1440 |       3 |       368.3 |
|    900 |       2 |       374.5 |   1920 |       3 |       528.3 |
|    958 |       2 |       403.5 |   1936 |       4 |       396.3 |
|    967 |       3 |       266.7 |   2020 |       4 |       417.3 |
|   1100 |       3 |         311 |   2150 |       4 |       449.8 |
|   1312 |       3 |       381.7 |   2560 |       4 |       552.3 |
|   1313 |       3 |         326 |   3200 |       4 |         700 |

Each video has a thumbnail with 12 pixel corners, then a 12 pixel gap. A 36 pixel channel picture
stands left of the text, with 12 pixels between them. Titles are 16 pixel medium type on 22 pixel
lines and are cut off after two lines. The channel and the details are 14 pixel type on 20 pixel
lines.

### Search results

Results are at most 1250 pixels wide and centered. The thumbnail takes half of that, up to 500
pixels, with 12 pixel corners. The text starts 16 pixels to its right, and results are 16 pixels
apart.

| Window | Thumbnail width |
| -----: | --------------: |
|    800 |           324.5 |
|   1100 |           474.5 |
|   1440 |             500 |
|   1920 |             500 |

Titles are 18 pixel regular type on 26 pixel lines and are cut off after two lines. Below them are
the views and age in 12 pixel type, a row with a 24 pixel channel picture and the channel name, and
one line of the description.

### Suggested videos

Suggestions stand beside the player on a watch page. Their column is 27.5% of the window without 30
pixels, and at least 320 pixels wide.

| Window | Column width |
| -----: | -----------: |
|   1280 |       343.75 |
|   1440 |       387.75 |
|   1920 |       519.75 |

At 1000 pixels there is no such column, and the suggestions move below the player. The exact width at
which that happens was not measured. FeedLens switches at 1016.

The thumbnail takes 62.5% of the column and has 8 pixel corners. The text starts 12 pixels to its
right, and videos are 8 pixels apart. Titles are 14 pixel medium type on 20 pixel lines and are cut
off after three lines. Channel and details are 12 pixel type on 18 pixel lines.

### Channel videos

The channel page grows in steps of 218 pixels, from two steps to six.

| Window | Content width | Columns | Video width |
| -----: | ------------: | ------: | ----------: |
|   1024 |           872 |       2 |         420 |
|   1280 |          1090 |       3 |       347.3 |
|   1440 |          1090 |       3 |       347.3 |
|   1920 |          1308 |       3 |         420 |

Videos have no channel picture or name here, because they are all from the same channel. The title
gets the full width except for the menu button.

## Phone

The bar at the top is 48 pixels high and the one at the bottom 57.

**Home, search results, suggested videos and subscriptions.** Thumbnails go from edge to edge without
rounded corners. The text starts 12 pixels below, next to a 40 pixel channel picture, and 48 pixels on
the right stay free for the menu button. Titles are 14 pixel regular type on 17.5 pixel lines and are
cut off after two lines. The line with the channel, views and age is 12 pixel type at 60% opacity.
There are 24 pixels between search results and about 12 between suggested videos.

YouTube showed that line in two ways: "Channel • 277K • 10h ago" and "Channel • 48K views • 11 hours
ago". FeedLens uses the second.

The bar at the top of a watch page is dark in the light theme as well.

**Channel videos.** Rows are 102 pixels high. The thumbnail is 160 × 90 pixels with 8 pixel corners.
The text starts 180 pixels from the left edge and ends 68 pixels before the right one, where the menu
button needs its space. Titles are cut off after three lines. Views and age are never torn apart. When
they do not fit next to each other, the age moves to a second line, 19 pixels below the first. YouTube
leaves 30 pixels for both, so the lower edge of the second line is cut off. FeedLens does the same.

## Titles in Hebrew and Arabic

On YouTube in English, every title starts on the left, even when it is read from the right. The
ellipsis of a long title stays on the right, so it covers the beginning of its last line instead of
the end. FeedLens shows the same. Its list of where a title is cut off counts these letters
correctly, but marks them at the end.

Titles on desktop cards, meaning home, subscriptions, suggested videos and channel pages, have their
own reading direction. In search results and on phones, they follow the page. This only makes a
difference when a title mixes scripts or ends with a punctuation mark. Channel names always have
their own direction and never change places with the numbers next to them.

## What was estimated

These parts could not be measured without an account, or were not visible while measuring:

- The home page with recommendations, on desktop and phone
- The subscriptions feed
- The top bar, menu and bottom bar as signed-in viewers see them
- Shelves of Shorts between the videos
- Ages in minutes and years, which follow the pattern of the measured ones
- The exact window width at which suggestions move below the player

If you can compare any of these with your own account, a
[bug report](https://github.com/quangshuynh/feedlens/issues/new?template=bug_report.yml) with the
window width and a screenshot helps a lot. Please hide your account details first.

## YouTube's own limits for thumbnails and titles

Read on December 22, 2026:

- [Thumbnails](https://support.google.com/youtube/answer/72431): 3840 × 2160 pixels recommended, at
  least 640 pixels wide, 16:9, JPG or PNG, up to 50 MB
- [Titles](https://support.google.com/youtube/answer/57407): up to 100 characters

FeedLens points out when something is outside these limits, but never stops you from trying it.

## Checking the numbers again

YouTube will change. To bring a page up to date:

1. Open the page on YouTube, signed out, and set the window to one of the widths in the tables. Most
   browsers can show the page's inner width in their developer tools. Add the scrollbar if it takes
   up space.
2. Read sizes with `getBoundingClientRect()` and styles with `getComputedStyle()`.
3. Change the rule in `src/youtube/layout.ts` and the expected values in its test.
4. Update this page, including the date.
5. Run `npm run test:visual:update`, and look at the changed screenshots before you commit them.

Please do not copy YouTube's icons, logo or typeface files into this repository.

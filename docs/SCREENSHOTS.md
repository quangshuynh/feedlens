# Screenshots

These pictures were taken from the production build of version 1.0.0, in Chromium. They show the sample project, which opens
from the front page of [FeedLens](https://quangshuynh.github.io/feedlens/). Every video and channel in it is fictional.

- [Workspace](#workspace)
- [Pages](#pages)
- [Videos around yours](#videos-around-yours)
- [Compare](#compare)
- [Inspect](#inspect)
- [Export](#export)
- [Front page and projects](#front-page-and-projects)
- [Tablet and phone](#tablet-and-phone)
- [Taking them again](#taking-them-again)

## Workspace

The simulated page is the largest thing on the screen. The feed list, the variations and the details stand around it, and the
two side panels can be resized or closed. Amber marks what is yours.

![Dark workspace with a simulated YouTube home page, the feed list on the left, three variations below and the details on the right](screenshots/workspace-dark.webp)

The theme of FeedLens and the theme of the YouTube page are separate. Here both are light, with search results on the stage.

![Light workspace with simulated YouTube search results](screenshots/workspace-light.webp)

## Pages

Suggested videos beside a player:

![A simulated watch page with the tested video second in the column of suggestions](screenshots/suggested-videos.webp)

The Videos tab of a channel, with a separate list of earlier uploads around the new one:

![A simulated channel page with nine uploads in the same style](screenshots/channel-videos.webp)

A phone page. The canvas stays neutral, so nothing competes with the thumbnails:

![A simulated phone home page in the middle of an empty stage](screenshots/phone-page.webp)

## Videos around yours

Ten sample sets, and the sets you save yourself:

![The collections dialog with ten sets, each shown by four of its thumbnails](screenshots/collections.webp)

## Compare

Cards show versions side by side, exactly as they look on the chosen page:

![Three video cards named A, B and C on a light stage](screenshots/compare-cards.webp)

In feed repeats the whole page with only your video changed. All of them scroll together:

![Three identical dark home pages that differ in one thumbnail](screenshots/compare-feed.webp)

Sizes goes from the smallest place YouTube uses a thumbnail to the largest. At the top, a slider sets any other size:

![Rows of the same three thumbnails, each row larger than the one before](screenshots/compare-sizes.webp)

Titles shows what is left of a title in each place. The first one here is too long for most of them:

![Three titles with a list of pages. The end of the first title is dimmed where YouTube would cut it off](screenshots/compare-titles.webp)

The blind test hides the names and mixes the order after each pick:

![Three cards numbered 1 to 3 below the question Which one would you click](screenshots/blind-test.webp)

## Inspect

A lens changes how the page is drawn. Two tones keeps only the strongest shapes:

![The page in pure black and white, with the lens menu open](screenshots/lens.webp)

The contrast between two spots in the thumbnail:

![A dialog with two points on the thumbnail and the result, 6.4 to 1](screenshots/contrast.webp)

## Export

The dialog previews the finished image:

![The export dialog with a feedback sheet, its question, format and size](screenshots/export.webp)

This is the file it saves, shown here in the light theme:

![A feedback sheet with three versions, the letters A to C and a row of small thumbnails](screenshots/feedback-sheet.webp)

## Front page and projects

![The front page with a short introduction and a working demo](screenshots/front-page.webp)

![The projects page with four projects and an explanation of where they are stored](screenshots/projects.webp)

## Tablet and phone

On an upright tablet, the details move below the page:

![The workspace at 820 by 1180 pixels](screenshots/tablet.webp)

On a phone, each part has its own tab:

| Edit                                                                          | Preview                                                                        |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![Thumbnail, checks and title on a phone](screenshots/phone-edit.webp)        | ![A simulated phone page above the variations](screenshots/phone-preview.webp) |
| **Feed**                                                                      | **Compare**                                                                    |
| ![The list of all videos in the feed on a phone](screenshots/phone-feed.webp) | ![Two versions below each other on a phone](screenshots/phone-compare.webp)    |

## Taking them again

After a change to the look, update them with the commands below. [`scripts/screenshots.mjs`](../scripts/screenshots.mjs) opens the
sample project in Chromium and saves each picture as WebP.

```sh
npm run build
npm run screenshots
```

Add the beginning of one or more names to take only some, for example `npm run screenshots -- lens phone`. The screenshots that tests
compare are a different set, described in [TESTING.md](TESTING.md#screenshots).

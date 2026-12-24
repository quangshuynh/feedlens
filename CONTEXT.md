# Context

Why FeedLens exists, who it is for and what its words mean. For how it is built, read
[ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Why it exists

A thumbnail is made at full size on an empty canvas. Viewers meet it a few centimeters wide, next to a dozen others, and
decide in a moment. What looked strong alone can disappear there: the text is too small, the colors match the neighbors,
or half of the title is missing.

People in Bog's YouTube creator community asked for a way to see that before publishing. FeedLens is the answer to that
feedback.

## Who it is for

- **Creators** with a finished or nearly finished thumbnail who want to choose between versions. Some publish their first
  video, others do it for a living. They know YouTube very well and design vocabulary less so.
- **People they ask for feedback**, who see an exported image in a chat or forum and may never open FeedLens.

Most of the work happens on a computer. Uploading, editing a title, looking at a page and comparing have to work on a phone
too.

## What it promises

1. **Free.** No ads, subscriptions, paid features or accounts.
2. **Private.** Images and projects stay in the browser.
3. **Honest.** It shows what a page looks like and says where it is only an estimate. It never predicts clicks.
4. **Independent.** It has no connection to YouTube or Google, and says so.
5. **Small.** It does one thing well. Ideas that would turn it into a platform belong elsewhere.

## Words

The interface and the code use these words for the same things.

| Word               | Meaning                                                                   | In the code                           |
| ------------------ | ------------------------------------------------------------------------- | ------------------------------------- |
| Project            | One video in the making, with everything around it                        | `Project`                             |
| Variation          | One thumbnail with one title. Named A, B, C and so on                     | `Variation`                           |
| Your video         | The video being tested. Its place on the page shows the open variation    | `own`, `OWN_VIDEO`                    |
| Feed               | All videos on a page in order, with yours among them                      | `VideoList`, `composeFeed()`          |
| Competing videos   | The other videos on every page except the channel page                    | `doc.competitors`                     |
| Earlier uploads    | The other videos on the channel page                                      | `doc.uploads`                         |
| Collection         | A set of competing videos to use again, bundled or saved by someone       | `SampleCollection`, `Collection`      |
| Page               | The YouTube page that is simulated, such as search results                | `Surface`                             |
| Simulation         | Everything that looks like YouTube                                        | `src/youtube`                         |
| Shell              | Everything that looks like FeedLens                                       | `src/features`, `src/ui`              |
| Stage              | The gray area with the simulated page on it                               | `Stage`                               |
| Strip              | The variations below the stage                                            | `Filmstrip`                           |
| Feed list, details | The panels to the left and right of the stage                             | `FeedPanel`, `Inspector`              |
| Rail               | The narrow bar on the left edge with recent projects                      | `Rail`                                |
| Lab                | The Compare screen                                                        | `src/features/compare`, `LabSettings` |
| Lens               | A way to draw the page that takes something away, such as color or detail | `src/media/lens.ts`                   |
| Marker, brackets   | The amber corners around your video or the selected thumbnail             | `FeedOverlay`, `Brackets`             |
| Sample             | Bundled, fictional content                                                | `src/samples`                         |

## What shaped it

- **It costs nothing to run.** GitHub Pages serves static files, so there is no server, no database and no secret. That is why
  addresses use `#`, the security policy is part of the page and projects travel as files.
- **YouTube shares little without a key.** The official way to look up a video by its link returns the title, channel name and
  thumbnail. A key inside a public app could be copied, and scraping breaks YouTube's terms, so everything else is typed in.
- **Some pages need an account.** The home and subscriptions feeds were not measured with one. They are estimates and marked
  as such in the app and in [YOUTUBE_LAYOUT.md](docs/YOUTUBE_LAYOUT.md#what-was-estimated).
- **Browsers can delete what they store.** FeedLens says so, asks for lasting storage when someone wants it, and makes
  exporting easy.

The reasons behind single technical choices are in [ARCHITECTURE.md](docs/ARCHITECTURE.md#decisions), and those behind the look
in [DESIGN.md](docs/DESIGN.md).

## Where it stands

Interval 1.0 is the first public version. [CHANGELOG.md](CHANGELOG.md) lists what it contains and
[ROADMAP.md](docs/ROADMAP.md) what could follow.

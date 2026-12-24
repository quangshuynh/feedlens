<h1 align="center">
  <a href="https://quangshuynh.github.io/feedlens/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg" />
      <img src="docs/brand/logo-light.svg" alt="FeedLens" width="280" />
    </picture>
  </a>
</h1>

<p align="center"><strong>See how your next video stands out.</strong></p>

FeedLens puts your YouTube thumbnail and title into a simulated YouTube page, among the videos they will
compete with. Compare versions under the same conditions, check what stays readable at small sizes, and
export an image to ask other people what they think.

It is free and open source, runs in your browser and needs no account. Your images never leave your device.

**[Open FeedLens](https://quangshuynh.github.io/feedlens/)** or read the **[user guide](docs/USER_GUIDE.md)**.

![The FeedLens workspace: a simulated YouTube home page in the middle, with the video being tested marked by amber corners. The feed list is on the left, the variations below and the details on the right.](docs/screenshots/workspace-dark.webp)

## What it does

- **Preview on realistic pages.** Home, search results, suggested videos, channel videos and subscriptions, on
  desktop and phone, in YouTube's light and dark theme and at common or custom window widths. Titles are cut off where
  YouTube cuts them off.
- **Choose the videos around yours.** Ten sets of fictional videos are included, from automotive to video essays.
  Add your own images, or paste YouTube links to place real, public videos next to yours. Reorder them, shuffle
  them and save a set for other projects.
- **Compare versions.** Look at them side by side, in identical feeds, swapped in the same spot, at every size
  YouTube uses, or in a blind test. Mix every thumbnail with every title to find pairs you had not thought of.
- **Inspect a thumbnail.** See it in grayscale, in a few tones, blurred or with a color vision deficiency, and
  measure the contrast between any two spots.
- **Export without a watermark.** Save feeds, single cards, side by side images and feedback sheets for your
  community as PNG or JPEG, or copy them.
- **Keep your projects.** They save by themselves in your browser, with undo and redo, and move to another
  computer as a file.

FeedLens does not score thumbnails or predict clicks. It helps you look carefully. To test versions with real
viewers, use [A/B testing in YouTube Studio](https://support.google.com/youtube/answer/13861714).

| Every version in the same feed                                                                                   | Every size YouTube uses                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| ![Three simulated home pages that differ only in the thumbnail of one video](docs/screenshots/compare-feed.webp) | ![Three thumbnails in rows from 96 to 368 pixels wide](docs/screenshots/compare-sizes.webp)                                      |
| **Only the strongest shapes**                                                                                    | **A sheet to ask your community**                                                                                                |
| ![A simulated page reduced to black and white, with the menu of lenses open](docs/screenshots/lens.webp)         | ![Three versions with the letters A, B and C below the question Which one would you click](docs/screenshots/feedback-sheet.webp) |

[More screenshots](docs/SCREENSHOTS.md), also on tablets and phones.

## Good to know

- **The pages are simulations.** They were rebuilt from measurements of YouTube's public pages in December 2026.
  YouTube differs between accounts, devices, experiments and regions, and pages that need an account are
  estimates. [What was measured and what differs](docs/YOUTUBE_LAYOUT.md)
- **Projects live in one browser.** It can delete them, for example when you clear site data. Export a project file
  for anything you want to keep. [What is stored and where](docs/PRIVACY.md)
- **Importing a link brings the title, channel name and thumbnail.** YouTube does not share views, length and age
  without an API key, so you type those in.
- **Not included yet:** Shorts, ads, playlists and the YouTube app. [Ideas for later](docs/ROADMAP.md)

## Run it yourself

You need [Node.js](https://nodejs.org/) 22 or newer.

```sh
git clone https://github.com/quangshuynh/feedlens.git
cd feedlens
npm ci
npm run dev
```

Then open <http://localhost:5173/feedlens/>.

`npm run build` writes the finished site to `dist/`. It is a folder of static files and works on any web host. If you
serve it from another address, change `base` in [vite.config.ts](vite.config.ts) and the links in
[index.html](index.html).

## Documents

| About              | Read                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Using FeedLens     | [User guide](docs/USER_GUIDE.md), [privacy](docs/PRIVACY.md), [screenshots](docs/SCREENSHOTS.md)                                                                                         |
| The previews       | [How FeedLens rebuilds YouTube's pages](docs/YOUTUBE_LAYOUT.md)                                                                                                                          |
| Working on it      | [Contributing](CONTRIBUTING.md), [context](CONTEXT.md), [architecture](docs/ARCHITECTURE.md), [design](docs/DESIGN.md), [testing](docs/TESTING.md), [rules for coding agents](AGENTS.md) |
| Past and future    | [Changelog](CHANGELOG.md), [roadmap](docs/ROADMAP.md)                                                                                                                                    |
| Credits and safety | [Asset attribution](docs/ASSET_ATTRIBUTION.md), [security](SECURITY.md)                                                                                                                  |

## Contributing

[Report a problem](https://github.com/quangshuynh/feedlens/issues/new?template=bug_report.yml) or
[suggest a feature](https://github.com/quangshuynh/feedlens/issues/new?template=feature_request.yml). Pull requests are
welcome, and so are screenshots of pages that look different on your YouTube.
[CONTRIBUTING.md](CONTRIBUTING.md) explains how to start.

The idea for FeedLens came from feedback in Bog's YouTube creator community.

## License

The code and the sample artwork are available under the [MIT license](LICENSE). Typefaces, icons and libraries by other
people keep their own licenses, listed in [asset attribution](docs/ASSET_ATTRIBUTION.md). All sample videos, channels and
thumbnails are fictional.

FeedLens is an independent creator tool. It is not affiliated with or endorsed by YouTube or Google. YouTube is a
trademark of Google LLC.

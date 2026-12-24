# Roadmap

Interval 1.0 is a complete tool on its own. This page collects what could come next. Nothing here is a promise, and
the order can change with [feedback](https://github.com/quangshuynh/feedlens/issues).

Three rules decide what gets in:

1. FeedLens stays free, works without an account and does not need a server for anything it does today.
2. It helps people look. It does not predict clicks or rank thumbnails.
3. It stays small. An idea that would turn it into an all-in-one creator platform belongs in another tool.

## Next interval

Suggested for 1.1, because they make what exists more accurate or more useful:

- **Measure the pages that need an account.** The home feed, the subscriptions feed and the YouTube app are
  estimated or missing. See [what was estimated](YOUTUBE_LAYOUT.md#what-was-estimated).
- **Shorts shelves and ads.** They change what surrounds a video, and with it how much it stands out.
- **Playlists, end screens and embedded players** as more places to preview.
- **Work offline.** All files are static, so the app could open without a connection.
- **More languages** for the interface and for ages and view counts on the simulated pages.

## Later ideas

| Idea                            | Why it helps                                                   | What to solve first                                                           |
| ------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Browser extension               | Send a video from YouTube to FeedLens with one click           | Store reviews, permissions people can trust, updates when YouTube changes     |
| Preview directly on YouTube     | See your thumbnail in your own real feed                       | Needs the extension. YouTube's page structure changes often                   |
| Better import of public details | Views, length and age without typing                           | The official API needs a key. A key inside a public app can be copied         |
| Community voting                | Let others choose between versions                             | Needs a server, protection against abuse and a clear privacy promise          |
| Shareable project links         | Send a project without a file                                  | Needs storage online, or very small projects inside the link                  |
| Visual analysis of thumbnails   | Point out small text, low contrast or a covered corner         | Must describe and never score. Can run in the browser                         |
| Reading text in thumbnails      | Check whether words are readable at small sizes                | Text recognition in the browser is a large download, so it has to be optional |
| YouTube Studio integration      | Bring drafts in and send a finished thumbnail back             | Needs sign-in and Google's review of the app                                  |
| Transcriber integration         | Title ideas from what is said in the video                     | A shared file format between the tools                                        |
| Cutora integration              | Pick a frame from the edit as a starting point for a thumbnail | A shared file format between the tools                                        |
| Optional synchronization        | The same projects on several devices                           | Costs, accounts and encryption. Must stay optional                            |

FeedLens has to stay useful by itself. Each integration is an extra door, never a requirement.

## Not planned

- Predictions of click-through rate, "virality" scores or an automatic winner
- Ads, subscriptions or paid features
- Scraping YouTube or sending requests through someone else's proxy
- Editing thumbnails. Good tools for that exist already

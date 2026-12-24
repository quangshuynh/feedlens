# Privacy

Your thumbnails, titles and projects stay in your browser. FeedLens has no accounts, no analytics, no
ads, no cookies and no server that could receive your work. The app shows a shorter version of this page
under [Privacy](https://quangshuynh.github.io/feedlens/#/privacy).

## What is stored, and where

| What                                                                           | Where                               | Removed when                                           |
| ------------------------------------------------------------------------------ | ----------------------------------- | ------------------------------------------------------ |
| Projects, saved collections, uploaded images                                   | IndexedDB database `feedlens`       | You delete them, delete everything, or clear site data |
| Theme, open panels and sections, their sizes, single-key shortcuts and similar | localStorage `feedlens:preferences` | You delete everything or clear site data               |

Deleting a project or a collection also deletes its images, unless something else uses them. An image that you
replaced or removed is kept until a later visit, so that undo can bring it back.

Anyone who uses the same browser profile on the same device can open your projects.

## When FeedLens goes online

**Loading the app.** The files come from GitHub Pages, or from Vercel at addresses ending in `vercel.app`. Like
any web host, that company sees your IP address when you visit. See the
[GitHub privacy statement](https://docs.github.com/site-policy/privacy-policies/github-privacy-statement) and the
[Vercel privacy notice](https://vercel.com/legal/privacy-notice).

**Importing a video from a YouTube link.** This happens only when you ask for it. Your browser requests the
public details from `www.youtube.com/oembed` and the thumbnail from `i.ytimg.com`. The requests carry no
cookies and no referrer. YouTube sees your IP address and which video you asked for.

There is nothing else. Fonts, icons and sample images are part of the app and are not loaded from other
sites. The published page has a Content Security Policy that makes the browser block requests to any other
address. The end-to-end tests also fail when a page contacts another site.

## Things to know

- **Links open other sites.** GitHub and YouTube Help have their own privacy rules.
- **Project files contain your work.** They are plain JSON with your images inside. Share one only with
  people who may see the thumbnails and titles in it. Images up to 1920 pixels wide and 1.5 MB are stored
  exactly as they are, so a photo can still contain hidden details such as the place where it was taken.
  Larger images are stored as a new copy without them. Exported pictures never contain them.
- **GitHub Pages sites of one account share an address.** Everything under `quangshuynh.github.io` counts as
  one site for the browser. The storage estimate on the projects page can include other projects hosted
  there. **Delete everything** removes only what FeedLens stored. Clearing the site's data in your browser
  settings removes the data of all of them.
- **"Ask the browser to keep them"** uses the browser's own setting for lasting storage. It makes automatic
  clean-up less likely. It is not a backup.

## Changes

If FeedLens ever needs to send or store more than this, the change will be described here and in the
[changelog](../CHANGELOG.md) first. Analytics or tracking will not be added without a clear announcement.

Questions are welcome in the [issues](https://github.com/quangshuynh/feedlens/issues). To report a security
problem, see [SECURITY.md](../SECURITY.md).

# Security

## Supported version

Only the published version at [quangshuynh.github.io/feedlens](https://quangshuynh.github.io/feedlens/) gets fixes.
It always comes from the `main` branch.

## Reporting a problem

Please do not describe a security problem in a public issue.

1. Open the **Security** tab of the [repository](https://github.com/quangshuynh/feedlens) and choose **Report a
   vulnerability**. Only the maintainer can read the report.
2. If that button is missing, open an issue that says you found a security problem, without any details, and ask
   for a private way to send them.

Include what someone could do with it, the steps to see it and the browser you used. FeedLens is maintained by one
person in their spare time, so an answer can take some days.

## What matters most here

FeedLens has no server and no accounts, so there is nothing to break into from afar. These are the parts where a
mistake could hurt someone:

- **Opening files from others.** Images and project files can come from strangers. A file must never run code, reach
  another site or damage projects that already exist.
- **Requests to other sites.** Only an import from a YouTube link may contact another site.
- **Dependencies.** Code from other people ends up in the published app.

## How FeedLens protects people

- A Content Security Policy blocks scripts from other places, plugins, forms and requests to unknown addresses.
- Images are recognized by their contents, not by their name. Only PNG, JPEG, WebP and AVIF are accepted. SVG files are
  refused, because they can contain scripts.
- Project files are checked field by field. Unknown fields are dropped, and links are built again from the id of the
  video. A file always becomes a new project. Its images are stored under ids made from their contents, so it cannot
  replace an image of another project.
- Files that could crash the tab are refused: images over 100 MB or 100 megapixels, and project files over 400 MB.
- Texts are shown as text and never as HTML. ESLint rejects `dangerouslySetInnerHTML` and similar shortcuts.
- The project uses few dependencies, and a lockfile pins every version.
- No secrets are needed to build, test or publish.

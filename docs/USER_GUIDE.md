# User guide

FeedLens shows your YouTube thumbnail and title inside a simulated YouTube page, among other videos.
It runs in your browser at [quangshuynh.github.io/feedlens](https://quangshuynh.github.io/feedlens/).
There is nothing to install and no account.

- [Set up your video](#set-up-your-video)
- [Look at it on YouTube's pages](#look-at-it-on-youtubes-pages)
- [Choose the videos around it](#choose-the-videos-around-it)
- [Compare versions](#compare-versions)
- [Inspect a thumbnail](#inspect-a-thumbnail)
- [Export and ask for feedback](#export-and-ask-for-feedback)
- [Projects and storage](#projects-and-storage)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Questions and problems](#questions-and-problems)

To look around first, choose **Open the sample project** on the front page. You can change anything in
it, and restore it later from the projects page.

## Set up your video

Choose **Start creating** for an empty project, or drop a thumbnail anywhere on the page.

**Thumbnail.** Drop an image, paste one with Ctrl+V or Command+V, or choose a file. PNG, JPEG, WebP
and AVIF work, up to 100 MB. If the current variation already has a thumbnail, the new image becomes a
variation of its own, so nothing is replaced by accident. Use **Replace** to change the image of the
variation you are on.

**Title.** The preview changes while you type. **Where the title is cut off** lists every page and
shows which words do not fit there.

**Length, views and age.** Type them the way YouTube shows them. Large numbers can be written as `12.5K`,
`12,500` or `12.500`. When FeedLens cannot read a value, it says why and keeps the last one that worked.

**Your channel.** The name, picture, subscriber count and verified mark apply to every variation.

Under the thumbnail you see its dimensions, shape, file size and format. FeedLens tells you when
something conflicts with YouTube's rules, for example a title with more than 100 characters. These are
only notes. They never stop you.

Click a heading in the details panel to close a section you do not need. It stays closed until you open it
again. The buttons **Feed list** and **Details** in the header hide a whole panel, which leaves more room for
the preview.

## Look at it on YouTube's pages

The toolbar above the preview controls what you see:

| Control              | What it does                                                                   |
| -------------------- | ------------------------------------------------------------------------------ |
| Page                 | Home, search results, suggested videos, channel videos or subscriptions        |
| Desktop / Phone      | Switches the device                                                            |
| Width                | Common screen sizes, or any width you type. YouTube rearranges itself          |
| Light / Dark         | The theme of the YouTube page. The theme of FeedLens is separate               |
| Try another position | Moves your video to a random spot near the top of the feed                     |
| Mark your video      | Shows or hides the corner marks around your video                              |
| Lens                 | Removes color, blurs and more. See [inspect a thumbnail](#inspect-a-thumbnail) |
| Zoom                 | Fits the page to the window, or shows it at a fixed size                       |

The line below the preview says where your video is and whether viewers would see it without scrolling.

These pages are simulations. YouTube looks different across accounts, devices, regions and
experiments. [How FeedLens rebuilds YouTube's pages](YOUTUBE_LAYOUT.md) lists what was measured and
what was not.

## Choose the videos around it

The feed list on the left has every video on the page, in order. A thumbnail that works alone can
disappear next to the videos your audience really sees, so it is worth making this list realistic.

- **Sample collections.** Open **Collections** and choose the set closest to your topic: General,
  Automotive, Technology, Gaming, Education, Finance, Documentary, Lifestyle, Video essays or
  Entertainment. **Use this set** replaces the list. **Add to feed** keeps what is there. All sample
  videos and channels are fictional.
- **Videos from YouTube.** Choose **Add video**, then **From YouTube links**, and paste one or more links.
  FeedLens adds up to 20 at a time. The rest stay in the field for the next round, and so does every link that
  failed. FeedLens asks YouTube for the public title, channel name and thumbnail. YouTube does not share
  views, length and age this way, so check those numbers yourself.
- **Your own images.** Drop thumbnails on the list, or choose **From images**.
- **By hand.** **Blank video** adds an empty one. Select any video to change its details.

Drag videos to change their order. With the keyboard, use Alt with the up and down arrows. The button
with the crossed arrows at the top shuffles the other videos and leaves yours where it is.

To use a list again in another project, open **Collections** and save it under a name.

The channel page shows your earlier uploads instead. They are a separate list with its own order.

## Compare versions

Each version of your video is a **variation** with its own thumbnail and title. They stand in the strip
below the preview. Add more by dropping several images at once, or duplicate one and change its title.
The menu on each variation has **Rename**, **Move** and **Delete**. Undo brings back whatever you change, and
shows the variation it belongs to.

**Compare** at the top shows them together:

| View    | Use it to                                                                 |
| ------- | ------------------------------------------------------------------------- |
| Cards   | See versions next to each other, as they look on the selected page        |
| In feed | See the whole page once for each version. All of them scroll together     |
| Flip    | Swap versions in the same spot, which makes small differences easy to see |
| Sizes   | See each thumbnail from the smallest place YouTube uses it to the largest |
| Titles  | See where each title is cut off                                           |

**Compare by** decides what changes between versions:

- **Variations** compares them as they are.
- **Thumbnails** gives all of them the same title.
- **Titles** gives all of them the same thumbnail.
- **Every combination** mixes each thumbnail with each title, up to 24 pairs. If you like one that does
  not exist yet, keep it as a variation.

Variations with the same thumbnail or the same title have nothing to compare there. They appear once, with
all their letters, and a note says so.

You can also hide the thumbnails to judge the titles, or hide the titles to judge the thumbnails.

**Blind test** hides the names and mixes the order after each pick. When you are done, it shows how
often you chose each version. It tells you what you are drawn to, not what an audience will do.

## Inspect a thumbnail

**Lens** changes how the page is drawn, never your files:

- **Grayscale** shows whether it still reads without color.
- **Five tones** and **Two tones** show whether the subject separates from the background.
- **Protanopia, Deuteranopia** and **Tritanopia** simulate color vision deficiencies.
- **Blur** shows what is left at a glance. The shapes that survive are the ones people notice first.

**Measure contrast** compares two spots in the thumbnail, such as a word and its background. Drag the
points, or move them with the arrow keys. A ratio of 4.5 to 1 is the usual minimum for small text and 3
to 1 for large text.

FeedLens does not score your thumbnail or predict clicks. To find out which version works with real
viewers, use
[A/B testing for titles and thumbnails in YouTube Studio](https://support.google.com/youtube/answer/13861714).

## Export and ask for feedback

Choose **Export** or press Ctrl+E:

| Export         | What you get                                                              |
| -------------- | ------------------------------------------------------------------------- |
| Feed           | The simulated page, either the part on the screen or all of it            |
| Video card     | Your video alone, as it looks on the selected page                        |
| Side by side   | All versions in one image                                                 |
| Feedback sheet | All versions with letters and your question, ready to post in a community |
| Project file   | The whole project, to keep or to open in another browser                  |

Images are PNG or JPEG, at normal or double size. **Copy image** puts the image on your clipboard, so you
can paste it into a post or chat. There is no watermark. If you want to tell people where the image
comes from, turn on **Mention FeedLens**.

The dialog shows how large the image will be. Browsers have a limit, and the one on an iPhone or iPad is low.
FeedLens then makes the image as large as the browser allows, and says so.

## Projects and storage

Projects save by themselves in this browser on this device. The header says **Saved** when everything is
stored. When you come back, FeedLens opens the project you used last.

**Your browser can delete them.** That happens when you clear site data, when a cleaning tool does it, or
when the device runs out of space. Private windows forget everything when you close them. Export a project
file for anything you want to keep, and import it again on the projects page or by dropping it on the
window. A project file can have up to 400 MB. If yours would be larger, duplicate the project and remove a
different half of the images from each copy.

The projects page also shows how much space FeedLens uses. There you can ask the browser to keep your
projects longer, or delete everything.

Images wider than 1920 pixels or larger than 1.5 MB are stored as a smaller copy. The details panel still
shows the size of your original file, and that file is never changed.

## Keyboard shortcuts

Press `?` in a project to see this list. On a Mac, use Command instead of Ctrl.

| Keys                 | Action                                          |
| -------------------- | ----------------------------------------------- |
| Shift+1 to Shift+5   | Home, search, suggested, channel, subscriptions |
| D                    | Switch between desktop and phone                |
| T                    | Switch the YouTube theme                        |
| R                    | Try another position for your video             |
| M                    | Mark your video                                 |
| G                    | Look at it in grayscale                         |
| 1 to 9               | Show that variation                             |
| [ and ]              | Previous and next variation                     |
| C                    | Switch between preview and compare              |
| Ctrl+Z               | Undo                                            |
| Ctrl+Shift+Z, Ctrl+Y | Redo                                            |
| Ctrl+V               | Paste a thumbnail or a YouTube link             |
| Ctrl+E               | Export                                          |
| Alt+Up, Alt+Down     | Move the focused video                          |

Single keys do nothing while you type. If they get in the way of a screen reader or voice control, turn
them off in the same dialog.

## Questions and problems

**The import says a video cannot be found.** The video may be private, deleted or not embeddable. Add it
by hand: save its thumbnail, drop it on the feed list and type the title.

**The header says "Not saved".** Either the browser has no space left or it does not allow storage, which
is common in private windows. Export a project file before you close the page.

**An image is missing.** "This image is no longer stored" means that the browser removed it, or that it was
not in the project file you imported. Choose the image again.

**A title breaks at a different word than on my phone.** Text engines differ a little between devices. The
preview can be off by one word.

**Copying an image does not work.** Some browsers do not allow it. Download the image instead.

**Something else is wrong.**
[Report a problem](https://github.com/quangshuynh/feedlens/issues/new?template=bug_report.yml) or
[suggest a feature](https://github.com/quangshuynh/feedlens/issues/new?template=feature_request.yml).

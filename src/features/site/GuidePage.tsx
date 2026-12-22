import { LINKS } from '@/app/links';
import { Button } from '@/ui/Button';
import { setSession } from '../workspace/session';
import { Actions, Part, Reading } from './Reading';
import { SiteFrame } from './SiteFrame';
import { openSample, startCreating } from './start';

export function GuidePage() {
  return (
    <SiteFrame>
      <Reading
        title="Getting started"
        lead="FeedLens shows your thumbnail and title inside a simulated YouTube page, among other videos. The sample project is a good place to look around before you add anything of your own."
      >
        <Part title="Set up your video">
          <ol>
            <li>
              <strong>Add your thumbnail.</strong> Drop an image anywhere, paste one from your
              clipboard, or choose a file. PNG, JPEG, WebP and AVIF all work.
            </li>
            <li>
              <strong>Write your title.</strong> The preview changes as you type. “Where the title
              is cut off” lists what each page leaves out.
            </li>
            <li>
              <strong>Fill in the rest.</strong> Your channel name and picture, the length, views
              and age all take part in how a video looks in a feed.
            </li>
            <li>
              <strong>Choose the videos around it.</strong> Open Collections in the feed list and
              pick the set closest to your topic. Better still, add the videos you really compete
              with: paste their YouTube links, or drop their thumbnails on the list.
            </li>
            <li>
              <strong>Look around.</strong> Switch between the home page, search results, suggested
              videos, your channel and subscriptions, on desktop and phone, in light and dark. “Try
              another position” moves your video to a different spot in the feed.
            </li>
          </ol>
          <Actions>
            <Button variant="primary" onClick={() => void startCreating()}>
              Start creating
            </Button>
            <Button onClick={() => void openSample()}>Open the sample project</Button>
          </Actions>
        </Part>

        <Part title="Compare versions">
          <p>
            Each version is a variation with its own thumbnail and title. Add a few, then open
            Compare.
          </p>
          <ul>
            <li>
              <strong>Cards</strong> puts versions next to each other, and <strong>In feed</strong>{' '}
              repeats the whole page once for each of them.
            </li>
            <li>
              <strong>Flip</strong> swaps versions in the same spot, which makes small differences
              easy to see.
            </li>
            <li>
              <strong>Sizes</strong> shows each thumbnail from the smallest place YouTube uses it to
              the largest, and <strong>Titles</strong> shows where each title is cut off.
            </li>
            <li>
              <strong>Compare by</strong> decides what changes. Choose Thumbnails to keep the title
              the same, or Titles to keep the thumbnail the same.
            </li>
            <li>
              <strong>Blind test</strong> hides the names and changes the order after every pick. It
              shows which version you are drawn to, not what an audience will do.
            </li>
          </ul>
        </Part>

        <Part title="What to look for">
          <ul>
            <li>Is the subject still clear at the smallest size?</li>
            <li>
              Blur the page a little. The shapes that survive are the ones people notice first.
            </li>
            <li>
              Remove the color. If the subject melts into the background, color is doing all the
              work.
            </li>
            <li>
              Look at the bottom right corner. The video length covers it, so keep words and faces
              out of there.
            </li>
            <li>
              Read only the first half of a long title. On some pages, there is no room for more.
            </li>
            <li>
              Check the neighbors. In a loud feed a calm image can stand out, and the other way
              round.
            </li>
          </ul>
          <p>
            FeedLens cannot tell you which version will get more views, and it does not guess. To
            find out with real viewers,{' '}
            <a href={LINKS.youtubeTesting}>A/B test titles and thumbnails in YouTube Studio</a>. It
            shows up to three versions to your audience and compares how much watch time each
            brings.
          </p>
        </Part>

        <Part title="Share and ask">
          <p>
            Export saves the page, a single card, a side-by-side image or a comparison sheet with
            your question on it. You can also copy the image and paste it straight into a post or
            chat. Images have no watermark.
          </p>
        </Part>

        <Part title="Keep your work safe">
          <p>
            Projects save by themselves, in this browser only. Browsers can clear that storage: when
            you delete site data, when a cleaning tool does, or when the device runs out of space.
            Export a project file for anything you want to keep. You can import it again in any
            browser.
          </p>
        </Part>

        <Part title="Work faster">
          <p>
            Most tools have a shortcut. Number keys switch between variations, and Ctrl or Command
            with Z takes back almost anything.
          </p>
          <Actions>
            <Button onClick={() => setSession({ shortcutsOpen: true })}>
              Show keyboard shortcuts
            </Button>
          </Actions>
        </Part>
      </Reading>
    </SiteFrame>
  );
}

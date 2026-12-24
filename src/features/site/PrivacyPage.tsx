import { LINKS } from '@/app/links';
import { Button } from '@/ui/Button';
import { askToClearEverything } from '../projects/clear';
import { Actions, Part, Reading } from './Reading';
import { SiteFrame } from './SiteFrame';

export function PrivacyPage() {
  return (
    <SiteFrame>
      <Reading
        title="Privacy"
        lead="Your thumbnails, titles and projects stay in your browser. FeedLens has no accounts, no analytics, no ads, and no server that could receive your work."
      >
        <Part title="What is stored">
          <ul>
            <li>
              Projects, uploaded images and saved collections, in this browser’s own database.
            </li>
            <li>Your settings, such as the theme and the width of the panels.</li>
          </ul>
          <p>
            Nothing is copied anywhere else. Anyone who uses this browser on this device can open
            your projects.
          </p>
        </Part>

        <Part title="When FeedLens goes online">
          <ul>
            <li>
              <strong>To load the app.</strong> The files come from GitHub Pages, or from Vercel at
              addresses ending in vercel.app. Like any web host, that company sees your IP address
              when you visit. See <a href={LINKS.githubPrivacy}>GitHub’s privacy statement</a> and{' '}
              <a href={LINKS.vercelPrivacy}>Vercel’s privacy notice</a>.
            </li>
            <li>
              <strong>To import a video from a YouTube link.</strong> This happens only when you ask
              for it. Your browser fetches the title and thumbnail directly from YouTube, without
              cookies, so YouTube sees your IP address and which video you asked for.
            </li>
          </ul>
          <p>
            There is nothing else. The page carries a security policy that makes your browser block
            requests to any other address.
          </p>
        </Part>

        <Part title="Files you export">
          <p>
            Exported images and project files are made in your browser and go to your downloads. A
            project file contains your images and titles, so share it only with people who may see
            them.
          </p>
        </Part>

        <Part title="Delete your data">
          <p>
            You can remove everything FeedLens stored at any time. Clearing this site’s data in your
            browser settings does the same.
          </p>
          <Actions>
            <Button variant="danger" onClick={() => void askToClearEverything()}>
              Delete everything
            </Button>
          </Actions>
        </Part>
      </Reading>
    </SiteFrame>
  );
}

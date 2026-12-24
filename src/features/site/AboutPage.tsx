import { LINKS } from '@/app/links';
import { hrefTo } from '@/app/router';
import { ButtonLink } from '@/ui/Button';
import { Actions, Part, Reading } from './Reading';
import { SiteFrame } from './SiteFrame';

/** What each simulated page is based on. The full measurements are in docs/YOUTUBE_LAYOUT.md. */
const SOURCES = [
  {
    page: 'Search results',
    basis: 'Measured on YouTube, on desktop and on the phone website.',
  },
  {
    page: 'Suggested videos',
    basis: 'Measured on YouTube, on desktop and on the phone website.',
  },
  {
    page: 'Channel videos',
    basis:
      'Measured on YouTube, on desktop and on the phone website. Shown without a channel banner.',
  },
  {
    page: 'Home',
    basis:
      'The desktop grid was measured on a public YouTube page that uses the same one, because the home page is empty without an account. The phone version combines measured parts of other pages.',
  },
  {
    page: 'Subscriptions',
    basis: 'Not measured, because it needs an account. It follows the same grid as the home page.',
  },
] as const;

export function AboutPage() {
  return (
    <SiteFrame>
      <Reading
        title="About FeedLens"
        lead="FeedLens is a free tool for looking at YouTube thumbnails and titles the way viewers come across them: small, in passing and surrounded by other videos. The idea came from feedback in Bog’s YouTube creator community, where people wanted to see that before publishing."
      >
        <Part title="How close the previews are">
          <p>
            The pages are simulations. Their column counts, sizes, spacing, type and colors were
            measured on YouTube’s public pages in December 2026 and rebuilt from those numbers.
          </p>
          <table>
            <tbody>
              {SOURCES.map(({ page, basis }) => (
                <tr key={page}>
                  <th scope="row">{page}</th>
                  <td>{basis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Part>

        <Part title="What differs from YouTube">
          <ul>
            <li>
              YouTube looks different across accounts, devices, regions and experiments, and it
              changes often. Your viewers may see something else.
            </li>
            <li>
              Ads, Shorts, playlists and live streams are left out. They take up room in a real
              feed.
            </li>
            <li>
              Phone previews follow the website in a phone browser. The YouTube app is laid out
              differently.
            </li>
            <li>
              YouTube’s logo and icons are replaced with simple stand-ins, and its heading typeface
              with a similar one.
            </li>
            <li>
              Titles are measured with your browser’s text engine. Another device can break a line
              one word earlier or later.
            </li>
          </ul>
          <Actions>
            <ButtonLink href={LINKS.layoutNotes}>Read the measurements</ButtonLink>
          </Actions>
        </Part>

        <Part title="What it will not do">
          <p>
            FeedLens does not predict clicks, score thumbnails or pick a winner. It helps you look
            carefully. The decision is yours, and only real viewers can settle it.
          </p>
        </Part>

        <Part title="Independent">
          <p>
            FeedLens is an independent creator tool. It is not affiliated with, endorsed by or
            sponsored by YouTube or Google. YouTube is a trademark of Google LLC.
          </p>
          <p>
            Every sample video, channel and thumbnail is fictional and was made for FeedLens. Any
            likeness to a real channel is a coincidence.
          </p>
        </Part>

        <Part title="Open source">
          <p>
            The code is public under the MIT license. It builds on typefaces, icons and libraries by
            other people, listed in the <a href={LINKS.attribution}>credits</a> and with their{' '}
            <a href={LINKS.thirdPartyLicenses}>full licenses</a>. There are no ads, accounts or paid
            features. Read what that means for{' '}
            <a href={hrefTo({ page: 'privacy' })}>your privacy</a>.
          </p>
          <Actions>
            <ButtonLink href={LINKS.source}>Source code</ButtonLink>
            <ButtonLink href={LINKS.reportProblem}>Report a problem</ButtonLink>
            <ButtonLink href={LINKS.suggestFeature}>Suggest a feature</ButtonLink>
          </Actions>
        </Part>
      </Reading>
    </SiteFrame>
  );
}

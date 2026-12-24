import { hrefTo } from '@/app/router';
import { Button, ButtonLink } from '@/ui/Button';
import { Demo } from './Demo';
import { Features } from './Features';
import s from './HomePage.module.css';
import { SiteFrame } from './SiteFrame';
import { openSample, startCreating } from './start';

export function HomePage() {
  return (
    <SiteFrame>
      <div className={s.intro}>
        <h1>See how your next video stands out</h1>
        <div>
          <p>
            Put your thumbnail and title in a simulated YouTube feed, among the videos they compete
            with, before you publish. Free, without an account, and your images never leave your
            browser.
          </p>
          <div className={s.actions}>
            <Button size="large" variant="primary" onClick={() => void startCreating()}>
              Start creating
            </Button>
            <Button size="large" onClick={() => void openSample()}>
              Open the sample project
            </Button>
          </div>
        </div>
      </div>
      <Demo />
      <Features />
      <section className={s.start}>
        <h2>Drop a thumbnail anywhere on this page to begin</h2>
        <div className={s.actions}>
          <Button size="large" variant="primary" onClick={() => void startCreating()}>
            Start creating
          </Button>
          <ButtonLink size="large" href={hrefTo({ page: 'guide' })}>
            Read the guide
          </ButtonLink>
        </div>
      </section>
    </SiteFrame>
  );
}

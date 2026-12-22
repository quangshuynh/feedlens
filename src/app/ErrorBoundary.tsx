import { Component, type ReactNode } from 'react';
import { Button, ButtonLink } from '@/ui/Button';
import s from './ErrorBoundary.module.css';
import { LINKS } from './links';

/** A mistake in FeedLens should never look like lost work. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className={s.failed}>
        <h1>FeedLens ran into a problem</h1>
        <p>
          Your saved projects are still in this browser. Reloading usually fixes this. If it keeps
          happening, please report what you were doing.
        </p>
        <div>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
          <ButtonLink href={LINKS.reportProblem}>Report a problem</ButtonLink>
        </div>
      </main>
    );
  }
}

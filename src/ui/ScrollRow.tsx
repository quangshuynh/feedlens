import { useEffect, useState, type ReactNode } from 'react';
import { cx } from './cx';
import s from './ScrollRow.module.css';
import { useElementSize } from './useElementSize';

interface ScrollRowProps {
  children: ReactNode;
  /** Styles the row of controls itself, for example the space between them. */
  className?: string;
}

/** A row of controls that scrolls sideways when it has to, and fades out where it goes on. */
export function ScrollRow({ children, className }: ScrollRowProps) {
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const [scrolled, setScrolled] = useState(0);
  const { width: room } = useElementSize(scroller);
  const { width: needed } = useElementSize(content);

  useEffect(() => {
    if (!scroller) return;
    const update = () => setScrolled(scroller.scrollLeft);
    scroller.addEventListener('scroll', update, { passive: true });
    return () => scroller.removeEventListener('scroll', update);
  }, [scroller]);

  // Browsers round these numbers differently, so the last pixel does not count.
  const before = scrolled > 1;
  const after = needed - room - scrolled > 1;
  return (
    <div ref={setScroller} className={cx(s.scroller, before && s.before, after && s.after)}>
      <div ref={setContent} className={cx(s.content, className)}>
        {children}
      </div>
    </div>
  );
}

import { ChevronDown } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cx } from './cx';
import s from './Section.module.css';

interface SectionProps {
  title: string;
  children: ReactNode;
  /** Buttons shown at the end of the heading. */
  actions?: ReactNode;
  startOpen?: boolean;
}

/** A collapsible group of controls in a side panel. */
export function Section({ title, children, actions, startOpen = true }: SectionProps) {
  const [open, setOpen] = useState(startOpen);
  const bodyId = useId();
  return (
    <section className={s.section}>
      <div className={s.head}>
        <h3>
          <button
            type="button"
            className={s.toggle}
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen(!open)}
          >
            <ChevronDown size={14} className={cx(s.chevron, !open && s.closed)} />
            {title}
          </button>
        </h3>
        {open && actions}
      </div>
      <div id={bodyId} className={s.body} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

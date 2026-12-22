import { ChevronDown } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cx } from './cx';
import s from './Section.module.css';

interface SectionProps {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** A collapsible group of controls in a side panel. */
export function Section({ title, open, onToggle, children }: SectionProps) {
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
            onClick={onToggle}
          >
            <ChevronDown size={14} className={cx(s.chevron, !open && s.closed)} />
            {title}
          </button>
        </h3>
      </div>
      <div id={bodyId} className={s.body} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

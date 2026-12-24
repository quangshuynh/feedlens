import type { ReactNode } from 'react';
import s from './Reading.module.css';

interface ReadingProps {
  title: string;
  lead: ReactNode;
  children: ReactNode;
}

/** A page of text at a comfortable line length. */
export function Reading({ title, lead, children }: ReadingProps) {
  return (
    <article className={s.reading}>
      <header>
        <h1>{title}</h1>
        <p>{lead}</p>
      </header>
      {children}
    </article>
  );
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={s.part}>
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className={s.actions}>{children}</div>;
}

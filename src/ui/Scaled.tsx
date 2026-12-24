import { useState, type ReactNode } from 'react';
import s from './Scaled.module.css';
import { useElementSize } from './useElementSize';

interface ScaledProps {
  /** The natural width of the content. */
  width: number;
  scale: number;
  children: ReactNode;
}

/** Shrinks content without changing its layout, and takes up only the space it needs. */
export function Scaled({ width, scale, children }: ScaledProps) {
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const { height } = useElementSize(content);
  return (
    <div style={{ width: width * scale, height: height * scale }}>
      <div ref={setContent} className={s.content} style={{ width, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

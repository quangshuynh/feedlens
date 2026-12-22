import type { ImageRef } from '@/core/types';
import { useImageUrls } from '@/state/images';
import s from './Mosaic.module.css';

/** Four thumbnails are enough to recognize a set of videos. */
export function Mosaic({ refs }: { refs: readonly (ImageRef | null)[] }) {
  const shown = Array.from({ length: 4 }, (_, index) => refs[index] ?? null);
  const urlOf = useImageUrls(shown);
  return (
    <span className={s.mosaic} aria-hidden="true">
      {shown.map((ref, index) => {
        const url = urlOf(ref);
        // The four places never move, so their index is a stable key.
        return url ? <img key={index} src={url} alt="" loading="lazy" /> : <span key={index} />;
      })}
    </span>
  );
}

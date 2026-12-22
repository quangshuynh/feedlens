import { Check } from 'lucide-react';
import { countCharacters } from '@/core/text';
import s from './TitleFits.module.css';
import { useTitleFits } from './useTitleFits';

interface TitleFitsProps {
  title: string;
  desktopWidth: number;
  mobileWidth: number;
}

/** Shows how much of a title each page displays, with the lost part dimmed. */
export function TitleFits({ title, desktopWidth, mobileWidth }: TitleFitsProps) {
  const fits = useTitleFits(title, desktopWidth, mobileWidth);
  const trimmed = title.trim();
  if (!trimmed) return <p className={s.empty}>Write a title to see where each page cuts it off.</p>;
  return (
    <ul className={s.list}>
      {fits?.map(({ id, label, fits: whole, visible }) => (
        <li key={id} className={s.row}>
          <span className={s.head}>
            {label}
            <span className={s.result}>
              {whole ? (
                <>
                  <Check size={13} /> Fits
                </>
              ) : (
                `Shows ${countCharacters(visible)} of ${countCharacters(trimmed)}`
              )}
            </span>
          </span>
          {!whole && (
            <span className={s.text} dir="auto">
              {visible}
              <span className={s.lost}>{trimmed.slice(visible.length)}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

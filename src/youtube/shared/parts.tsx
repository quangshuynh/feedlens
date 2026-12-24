import { useState, type CSSProperties } from 'react';
import { formatAgeCompact, formatCompactCount, formatDuration } from '@/core/format';
import { graphemes } from '@/core/text';
import type { FeedItem } from '../types';
import { cx } from './helpers';
import { PlaysMark, VerifiedMark } from './icons';
import s from './shared.module.css';

interface ThumbProps {
  /** Omit for a loading placeholder. */
  item?: FeedItem;
  radius: number;
  /** Distance of the duration badge from the corner. */
  inset?: number;
  hidden?: boolean;
  className?: string;
}

export function Thumb({ item, radius, inset = 8, hidden = false, className }: ThumbProps) {
  const [loaded, setLoaded] = useState(false);
  const showImage = item?.thumbnailUrl && !hidden;
  return (
    <div
      className={cx(s.thumb, !(showImage && loaded) && s.blank, className)}
      style={{ borderRadius: radius }}
      data-yt-thumb
    >
      {showImage && (
        <img
          className={s.image}
          src={item.thumbnailUrl ?? ''}
          alt=""
          draggable={false}
          onLoad={() => setLoaded(true)}
        />
      )}
      {item && item.durationSeconds > 0 && !hidden && (
        <span className={s.duration} style={{ right: inset, bottom: inset }}>
          {formatDuration(item.durationSeconds)}
        </span>
      )}
    </div>
  );
}

const AVATAR_COLORS = [
  '#c2185b',
  '#0277bd',
  '#ef6c00',
  '#00796b',
  '#7b1fa2',
  '#455a64',
  '#5d4037',
  '#558b2f',
  '#d84315',
  '#3949ab',
];

function initialColor(name: string): string {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? '#455a64';
}

/** A channel picture, or the colored initial YouTube shows when a channel has none. */
export function Avatar({ name, url, size }: { name: string; url: string | null; size: number }) {
  const style: CSSProperties = { width: size, height: size };
  if (url) {
    return (
      <span className={s.avatar} style={style} aria-hidden="true">
        <img src={url} alt="" draggable={false} />
      </span>
    );
  }
  const initial = graphemes(name.trim())[0]?.toUpperCase() ?? '?';
  return (
    <span
      className={s.avatar}
      style={{ ...style, background: initialColor(name), fontSize: Math.round(size * 0.55) }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}

export function Verified({ size }: { size?: number }) {
  return (
    <span className={s.verified}>
      <VerifiedMark size={size} />
    </span>
  );
}

interface TitleProps {
  children: string;
  lines: number;
  /**
   * Whether Hebrew or Arabic is read in its own direction. YouTube does this on desktop cards only,
   * and lines start on the left even there.
   */
  ownDirection?: boolean;
  className?: string;
  hidden?: boolean;
}

export function Title({ children, lines, ownDirection, className, hidden }: TitleProps) {
  return (
    <p
      className={cx(s.clamp, hidden && s.concealed, className)}
      style={{ WebkitLineClamp: lines }}
      data-yt-title
    >
      {ownDirection ? <span dir="auto">{children}</span> : children}
    </p>
  );
}

/** "▷ 275K  10h ago", the compact metadata used by desktop cards. */
export function Counts({ item, className }: { item: FeedItem; className?: string }) {
  return (
    <div className={cx(s.counts, className)}>
      <PlaysMark />
      <span>{formatCompactCount(item.views)}</span>
      <span>{formatAgeCompact(item.age)}</span>
    </div>
  );
}

/**
 * The slot where YouTube shows its logo. A neutral stand-in keeps the layout accurate without
 * reproducing a trademark, and makes it clear in exported images that this is a preview.
 */
export function BrandSlot({ wordmark = true }: { wordmark?: boolean }) {
  return (
    <div className={s.brand}>
      <svg width="29" height="20" viewBox="0 0 29 20" aria-hidden="true">
        <rect width="29" height="20" rx="5" fill="#f03" />
        <path d="M11.5 5.6v8.8l7.6-4.4z" fill="#fff" />
      </svg>
      {wordmark && <span>Preview</span>}
    </div>
  );
}

export function Chips({
  labels,
  gap,
  active = 0,
}: {
  labels: string[];
  gap: number;
  active?: number;
}) {
  return (
    <div className={s.chips} style={{ gap }} aria-hidden="true">
      {labels.map((label, index) => (
        <span key={label} className={cx(s.chip, index === active && s.chipActive)}>
          {label}
        </span>
      ))}
    </div>
  );
}

export function SkeletonLine({ width, height = 14 }: { width: number | string; height?: number }) {
  return <span className={s.line} style={{ width, height }} />;
}

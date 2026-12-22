import { WORDMARK_PATH, WORDMARK_WIDTH } from './wordmark';

/** The bracket takes the text colour. The thumbnail is always amber: it stands for yours. */
const AMBER = '#e8a33d';

function Mark() {
  return (
    <>
      <path fill="currentColor" d="M8 6h48v11H19v41H8z" />
      <rect x="24" y="22" width="32" height="18" rx="1.5" fill={AMBER} />
    </>
  );
}

/** A viewfinder corner around a thumbnail, which together read as an F. */
export function Logomark({ size = 24, title }: { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <Mark />
    </svg>
  );
}

const LOGO_WIDTH = 74 + WORDMARK_WIDTH + 2;

export function Logo({ height = 24 }: { height?: number }) {
  return (
    <svg
      width={(height * LOGO_WIDTH) / 64}
      height={height}
      viewBox={`0 0 ${LOGO_WIDTH} 64`}
      role="img"
      aria-label="FeedLens"
    >
      <Mark />
      <path fill="currentColor" transform="translate(74 49.5)" d={WORDMARK_PATH} />
    </svg>
  );
}

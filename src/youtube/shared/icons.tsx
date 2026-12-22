/**
 * Small marks drawn for FeedLens that match the size and weight of YouTube's own. YouTube's
 * artwork is not copied. The remaining icons in the simulation come from Lucide (ISC licence).
 */
export function VerifiedMark({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="6" fill="currentColor" />
      <path
        d="m3.2 6.2 1.9 1.9 3.8-4"
        fill="none"
        stroke="var(--yt-bg)"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The outlined triangle shown before a view count. */
export function PlaysMark({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M2.5 2v8l7-4z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Three dots, the overflow menu on every video. */
export function MoreMark({ horizontal = false }: { horizontal?: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      transform={horizontal ? 'rotate(90)' : undefined}
    >
      <circle cx="12" cy="5.5" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="12" cy="18.5" r="1.7" />
    </svg>
  );
}

/** Stands in for the Shorts symbol. */
export function ShortsMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="6" y="2.5" width="12" height="19" rx="4" transform="rotate(14 12 12)" />
      <path d="M10.5 9.2v5.6l4.6-2.8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Stands in for the Subscriptions symbol. */
export function SubscriptionsMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="3" y="9" width="18" height="12" rx="2" />
      <path d="M5 6h14M7.5 3h9" />
      <path d="M10.3 12.2v5.6l4.6-2.8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

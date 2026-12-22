import type { AgeUnit, VideoAge } from './types';

const MAX_VIEWS = 99_999_999_999;
const MAX_DURATION = 99 * 3600 + 59 * 60 + 59;

const COUNT_STEPS = [
  { size: 1_000_000_000, suffix: 'B' },
  { size: 1_000_000, suffix: 'M' },
  { size: 1_000, suffix: 'K' },
] as const;

/**
 * Shortens a count the way YouTube does: one decimal below ten, none above, always rounded
 * down so 1,999 reads as 1.9K.
 */
export function formatCompactCount(count: number): string {
  const value = Math.max(0, Math.floor(count));
  for (const { size, suffix } of COUNT_STEPS) {
    if (value < size) continue;
    const scaled = value / size;
    const shown = scaled < 10 ? Math.floor(scaled * 10) / 10 : Math.floor(scaled);
    return `${shown}${suffix}`;
  }
  return String(value);
}

/** Subscriber counts keep three digits: 5.11M, 48.2K, 311K. */
export function formatSubscribers(count: number): string {
  const value = Math.max(0, Math.floor(count));
  for (const { size, suffix } of COUNT_STEPS) {
    if (value < size) continue;
    const scaled = value / size;
    const decimals = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
    // Counting in whole steps avoids floating point results such as 1.1499999.
    const shown = Math.floor(value / (size / 10 ** decimals)) / 10 ** decimals;
    return `${shown}${suffix}`;
  }
  return String(value);
}

/** The word that follows a number, as in "1 video" and "2 videos". */
export function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`;
}

export function formatViewsLong(count: number): string {
  if (count < 1) return 'No views';
  if (count === 1) return '1 view';
  return `${formatCompactCount(count)} views`;
}

const groupedNumber = new Intl.NumberFormat('en-US');

export function formatNumber(value: number): string {
  return groupedNumber.format(value);
}

/** Digits in groups: 1,234 or 1.234.567, and 12,34,567 as in India. */
const GROUPED = /^[1-9]\d{0,2}([.,])(?:\d{2,3}\1)*\d{3}$/;

/**
 * Commas and dots separate thousands in one country and decimals in the next, so their place
 * decides: in front of three digits they group, anywhere else they start the decimals.
 */
function readNumber(text: string, shortened: boolean): number | null {
  // With a K, M or B behind it, a single dot always starts the decimals: 1.234M.
  const decimal = shortened && /^\d+\.\d+$/.test(text);
  if (GROUPED.test(text) && !decimal) return Number(text.replace(/[.,]/g, ''));
  const [, whole = '', mark = '', end = ''] = /^(.*?)(?:([.,])(\d*))?$/.exec(text) ?? [];
  const readable = /^\d*$/.test(whole) || (GROUPED.test(whole) && !whole.includes(mark));
  return readable && whole + end !== '' ? Number(`${whole.replace(/[.,]/g, '')}.${end}`) : null;
}

/** Reads "12,345", "1.2M" or "850k". Returns null when the text is not a count. */
export function parseCount(text: string): number | null {
  const [, digits = '', letter] = /^(.*?)([kmb])?$/i.exec(text.replace(/[\s'’]/g, '')) ?? [];
  const count = readNumber(digits, letter !== undefined);
  if (count === null) return null;
  const size = COUNT_STEPS.find(({ suffix }) => suffix === letter?.toUpperCase())?.size ?? 1;
  // Rounding first removes floating point dust such as 1.1 * 1e6 = 1100000.0000000001.
  return Math.min(Math.floor(Number((count * size).toFixed(3))), MAX_VIEWS);
}

export function formatDuration(totalSeconds: number): string {
  const total = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

/** Reads "m:ss" or "h:mm:ss". A bare number is taken as minutes. */
export function parseDuration(text: string): number | null {
  const trimmed = text.trim();
  if (/^\d{1,4}$/.test(trimmed)) return Math.min(Number(trimmed) * 60, MAX_DURATION);
  if (!/^\d{1,4}(:\d{1,2}){1,2}$/.test(trimmed)) return null;
  const parts = trimmed.split(':').map(Number);
  if (parts.slice(1).some((part) => part > 59)) return null;
  const seconds = parts.reduce((total, part) => total * 60 + part, 0);
  return Math.min(seconds, MAX_DURATION);
}

const COMPACT_UNITS: Record<AgeUnit, string> = {
  minute: 'm',
  hour: 'h',
  day: 'd',
  week: 'w',
  month: 'mo',
  year: 'y',
};

/** "3d ago", used by the desktop site. */
export function formatAgeCompact({ value, unit }: VideoAge): string {
  return `${value}${COMPACT_UNITS[unit]} ago`;
}

/** "3 days ago", used by the mobile channel page. */
export function formatAgeLong({ value, unit }: VideoAge): string {
  return `${value} ${plural(value, unit)} ago`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`;
  const megabytes = bytes / 1024 ** 2;
  return `${megabytes < 10 ? megabytes.toFixed(1) : Math.round(megabytes)} MB`;
}

/** Describes a shape as a familiar ratio, or as a decimal when it is not close to one. */
export function formatAspectRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) return 'unknown';
  const ratio = width / height;
  const familiar: [number, number][] = [
    [16, 9],
    [9, 16],
    [4, 3],
    [3, 4],
    [1, 1],
    [3, 2],
    [2, 3],
    [21, 9],
    [16, 10],
  ];
  const match = familiar.find(([w, h]) => Math.abs(ratio - w / h) / (w / h) < 0.005);
  return match ? `${match[0]}:${match[1]}` : `${ratio.toFixed(2)}:1`;
}

const SINCE_STEPS = [
  { unit: 'minute', seconds: 60 },
  { unit: 'hour', seconds: 60 * 60 },
  { unit: 'day', seconds: 24 * 60 * 60 },
] as const;

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const calendar = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' });

/** When something last changed, for example "3 hours ago", "yesterday" or "on March 4, 2026". */
export function formatSince(timestamp: number, now = Date.now()): string {
  const seconds = Math.max(0, (now - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds >= 30 * 24 * 60 * 60) return `on ${calendar.format(timestamp)}`;
  const step = SINCE_STEPS.findLast((item) => seconds >= item.seconds) ?? SINCE_STEPS[0];
  return relative.format(-Math.floor(seconds / step.seconds), step.unit);
}

/**
 * YouTube's layout rules as plain arithmetic.
 *
 * YouTube positions its pages with media queries and scripts that react to the real window. The
 * simulation has to show any window size inside a small canvas, so the same results are computed
 * from a width instead. Every constant comes from measurements of the live site, recorded in
 * docs/YOUTUBE_LAYOUT.md, and the tests check these functions against the measured values.
 */

import type { Device, Surface } from '@/core/types';

/** Windows shows a classic scrollbar, which takes this much from the page. */
export const SCROLLBAR = 15;

export const DESKTOP_WIDTH = { min: 800, max: 3200 } as const;
export const MOBILE_WIDTH = { min: 320, max: 500 } as const;

export const MASTHEAD_HEIGHT = 56;
const FULL_GUIDE_FROM = 1313;
const MINI_GUIDE_FROM = 792;
const FOURTH_COLUMN_FROM = 1921;
const PAGE_MARGIN = 24;

export interface DesktopFrame {
  /** Window width, including the scrollbar. */
  viewport: number;
  /** Width available to the page. */
  page: number;
  guide: 240 | 72 | 0;
  /** Width beside the guide. */
  main: number;
}

export function desktopFrame(viewport: number): DesktopFrame {
  const page = viewport - SCROLLBAR;
  const guide = viewport >= FULL_GUIDE_FROM ? 240 : viewport >= MINI_GUIDE_FROM ? 72 : 0;
  return { viewport, page, guide, main: page - guide };
}

export interface GridLayout {
  columns: number;
  itemWidth: number;
  gap: number;
  rowGap: number;
  width: number;
}

function grid(available: number, minItem: number, maxColumns: number, maxItem: number): GridLayout {
  const gap = 16;
  const fitting = Math.floor((available + gap) / (minItem + gap));
  const columns = Math.min(maxColumns, Math.max(1, fitting));
  const itemWidth = Math.min(maxItem, (available - gap * (columns - 1)) / columns);
  return { columns, itemWidth, gap, rowGap: 32, width: itemWidth * columns + gap * (columns - 1) };
}

/** The home page and the subscriptions feed. */
export function homeGrid({ viewport, main }: DesktopFrame): GridLayout {
  return grid(main - PAGE_MARGIN * 2, 264, viewport >= FOURTH_COLUMN_FROM ? 4 : 3, 700);
}

export interface ChannelLayout {
  /** The centered column that holds the tabs and videos. */
  width: number;
  /** The banner and channel details sit slightly inside that column. */
  headerWidth: number;
  grid: GridLayout;
}

const CHANNEL_STEP = 218;

export function channelLayout({ main }: DesktopFrame): ChannelLayout {
  const steps = Math.min(6, Math.max(2, Math.floor(main / CHANNEL_STEP)));
  const width = steps * CHANNEL_STEP;
  return { width, headerWidth: width - 20, grid: grid(width - 16, 300, 3, 420) };
}

export interface SearchLayout {
  width: number;
  thumbnailWidth: number;
}

export function searchLayout({ main }: DesktopFrame): SearchLayout {
  const width = Math.min(1250, main - PAGE_MARGIN * 2);
  return { width, thumbnailWidth: Math.min(500, (width - 16) / 2) };
}

export interface WatchLayout {
  columns: 1 | 2;
  /** Width of the player and everything below it. */
  primary: number;
  /** Width of the suggestions. */
  secondary: number;
  /** Share of a suggestion taken by its thumbnail. */
  thumbnailShare: number;
  margin: number;
}

const WATCH_MARGIN = 16;
const WATCH_TWO_COLUMNS_FROM = 1016;

export function watchLayout({ viewport, page }: DesktopFrame): WatchLayout {
  const shared = { thumbnailShare: 0.625, margin: WATCH_MARGIN };
  if (viewport < WATCH_TWO_COLUMNS_FROM) {
    const width = page - WATCH_MARGIN * 2;
    return { ...shared, columns: 1, primary: width, secondary: Math.min(width, 640) };
  }
  const secondary = Math.max(320, 0.275 * (viewport - SCROLLBAR * 2));
  return { ...shared, columns: 2, primary: page - secondary - WATCH_MARGIN * 3, secondary };
}

/** Search results are very wide. On its own, a result only needs room for a full title. */
const SEARCH_CARD_WIDTH = 1010;

/** The width one video takes up on a surface, at the size YouTube shows it. */
export function cardWidth(surface: Surface, device: Device, viewport: number): number {
  if (device === 'mobile') return viewport;
  const frame = desktopFrame(viewport);
  switch (surface) {
    case 'search':
      return Math.min(SEARCH_CARD_WIDTH, searchLayout(frame).width);
    case 'suggested':
      return watchLayout(frame).secondary;
    case 'channel':
      return channelLayout(frame).grid.itemWidth;
    default:
      return homeGrid(frame).itemWidth;
  }
}

/**
 * Where a title sits on each surface: the width it wraps in, its type size and how many lines
 * it may use before YouTube cuts it off.
 */
export interface TitleBox {
  width: number;
  fontSize: number;
  lineHeight: number;
  fontWeight: number;
  lines: number;
}

const GRID_MENU = 24;
const AVATAR_COLUMN = 48;

export const titleBoxes = {
  homeDesktop: (viewport: number): TitleBox => ({
    width: homeGrid(desktopFrame(viewport)).itemWidth - AVATAR_COLUMN - GRID_MENU,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: 500,
    lines: 2,
  }),
  searchDesktop: (viewport: number): TitleBox => {
    const { width, thumbnailWidth } = searchLayout(desktopFrame(viewport));
    return {
      width: width - thumbnailWidth - 16 - 40,
      fontSize: 18,
      lineHeight: 26,
      fontWeight: 400,
      lines: 2,
    };
  },
  suggestedDesktop: (viewport: number): TitleBox => {
    const { secondary, thumbnailShare } = watchLayout(desktopFrame(viewport));
    return {
      width: secondary * (1 - thumbnailShare) - 12,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 500,
      lines: 3,
    };
  },
  channelDesktop: (viewport: number): TitleBox => ({
    width: channelLayout(desktopFrame(viewport)).grid.itemWidth - GRID_MENU,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: 500,
    lines: 2,
  }),
  /** Home, search, up next and subscriptions share one item on the mobile site. */
  feedMobile: (viewport: number): TitleBox => ({
    width: viewport - 64 - 48,
    fontSize: 14,
    lineHeight: 17.5,
    fontWeight: 400,
    lines: 2,
  }),
  channelMobile: (viewport: number): TitleBox => ({
    width: viewport - 180 - 8 - 60,
    fontSize: 14,
    lineHeight: 17.5,
    fontWeight: 400,
    lines: 3,
  }),
};

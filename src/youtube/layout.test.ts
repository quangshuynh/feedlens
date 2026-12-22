import { describe, expect, it } from 'vitest';
import {
  cardWidth,
  channelLayout,
  desktopFrame,
  homeGrid,
  searchLayout,
  titleBoxes,
  watchLayout,
} from './layout';

/** Measured on youtube.com on 8 and 22 December 2026. See docs/YOUTUBE_LAYOUT.md. */

describe('guide', () => {
  it.each([
    [791, 0],
    [807, 72],
    [1312, 72],
    [1313, 240],
    [1920, 240],
  ])('at %ipx is %ipx wide', (viewport, guide) => {
    expect(desktopFrame(viewport).guide).toBe(guide);
  });
});

describe('home grid', () => {
  it.each([
    [791, 2, 356],
    [807, 2, 328],
    [900, 2, 374.5],
    [950, 2, 399.5],
    [958, 2, 403.5],
    [967, 3, 266.7],
    [1000, 3, 277.7],
    [1100, 3, 311],
    [1312, 3, 381.7],
    [1313, 3, 326],
    [1366, 3, 343.7],
    [1440, 3, 368.3],
    [1920, 3, 528.3],
    [1936, 4, 396.3],
    [2150, 4, 449.8],
    [2560, 4, 552.3],
    [3200, 4, 700],
  ])('at %ipx has %i columns of %fpx', (viewport, columns, itemWidth) => {
    const layout = homeGrid(desktopFrame(viewport));
    expect(layout.columns).toBe(columns);
    expect(layout.itemWidth).toBeCloseTo(itemWidth, 0);
  });
});

describe('search results', () => {
  it.each([
    [800, 324.5],
    [1100, 474.5],
    [1440, 500],
    [1920, 500],
  ])('at %ipx show thumbnails %fpx wide', (viewport, width) => {
    expect(searchLayout(desktopFrame(viewport)).thumbnailWidth).toBeCloseTo(width, 1);
  });
});

it.each([1000, 1440, 1920, 2560])(
  'a search result alone at %ipx keeps the width of the page',
  (width) => {
    expect(cardWidth('search', 'desktop', width)).toBe(searchLayout(desktopFrame(width)).width);
  },
);

describe('channel page', () => {
  it.each([
    [1024, 872, 2, 420],
    [1280, 1090, 3, 347.3],
    [1440, 1090, 3, 347.3],
    [1920, 1308, 3, 420],
  ])('at %ipx is %ipx wide with %i columns', (viewport, width, columns, itemWidth) => {
    const layout = channelLayout(desktopFrame(viewport));
    expect(layout.width).toBe(width);
    expect(layout.grid.columns).toBe(columns);
    expect(layout.grid.itemWidth).toBeCloseTo(itemWidth, 1);
  });
});

describe('watch page', () => {
  it.each([
    [1280, 343.75],
    [1440, 387.75],
    [1920, 519.75],
  ])('at %ipx has suggestions %fpx wide', (viewport, width) => {
    expect(watchLayout(desktopFrame(viewport)).secondary).toBeCloseTo(width, 2);
  });

  it('gives the player the rest of the row', () => {
    expect(watchLayout(desktopFrame(1440)).primary).toBeCloseTo(989.25, 2);
  });

  it('drops to one column in narrow windows', () => {
    expect(watchLayout(desktopFrame(1000)).columns).toBe(1);
    expect(watchLayout(desktopFrame(1280)).columns).toBe(2);
  });
});

describe('title boxes', () => {
  it('match the measured text columns', () => {
    expect(titleBoxes.homeDesktop(1440).width).toBeCloseTo(296.3, 1);
    expect(titleBoxes.suggestedDesktop(1440).width).toBeCloseTo(133.4, 1);
    expect(titleBoxes.channelDesktop(1440).width).toBeCloseTo(323.3, 1);
    expect(titleBoxes.feedMobile(375).width).toBe(263);
    expect(titleBoxes.channelMobile(375).width).toBe(127);
  });
});

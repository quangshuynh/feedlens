import { useEffect, useMemo, useState } from 'react';
import { longestFittingPrefix } from '@/core/text';
import { titleBoxes, type TitleBox } from '@/youtube/layout';

export interface TitleFit {
  id: keyof typeof titleBoxes;
  label: string;
  fits: boolean;
  /** The part of the title that viewers see. */
  visible: string;
}

const LABELS: Record<keyof typeof titleBoxes, string> = {
  homeDesktop: 'Home',
  searchDesktop: 'Search results',
  suggestedDesktop: 'Suggested videos',
  channelDesktop: 'Channel page',
  feedMobile: 'Phone feeds',
  channelMobile: 'Phone channel page',
};

const isMobile = (id: string) => id.endsWith('Mobile');

/**
 * Lays the whole title out as the simulation does and reads where its last visible line ends.
 * Browsers break the lines first. Only then do they take characters away from the last one, until
 * the ellipsis fits as well.
 */
function measure(title: string, box: TitleBox, probe: HTMLElement): Omit<TitleFit, 'id' | 'label'> {
  Object.assign(probe.style, {
    width: `${box.width}px`,
    font: `${box.fontWeight} ${box.fontSize}px/${box.lineHeight}px Roboto, Arial, sans-serif`,
  });
  const range = document.createRange();
  const write = (text: string) => {
    const node = document.createTextNode(text);
    probe.replaceChildren(node);
    range.selectNodeContents(node);
    return node;
  };
  write('…');
  const room = box.width - range.getBoundingClientRect().width;

  const node = write(title);
  const height = box.lines * box.lineHeight;
  if (probe.offsetHeight <= height + 1) return { fits: true, visible: title };

  const end = probe.getBoundingClientRect().top + height;
  const visible = longestFittingPrefix(title, (part) => {
    range.setEnd(node, part.length);
    const lines = [...range.getClientRects()];
    const last = lines.filter(({ top, bottom }) => (top + bottom) / 2 > end - box.lineHeight);
    if (last.some(({ top, bottom }) => (top + bottom) / 2 > end)) return false;
    const left = Math.min(...last.map((line) => line.left));
    const right = Math.max(...last.map((line) => line.right));
    return last.length === 0 || right - left <= room;
  });
  return { fits: false, visible: visible.trimEnd() };
}

function measureAll(title: string, desktopWidth: number, mobileWidth: number): TitleFit[] {
  const probe = document.createElement('div');
  probe.dir = 'auto';
  probe.style.cssText =
    'position:absolute;top:0;left:0;visibility:hidden;overflow-wrap:break-word;white-space:normal';
  document.body.append(probe);
  try {
    return (Object.keys(titleBoxes) as (keyof typeof titleBoxes)[]).map((id) => {
      const box = titleBoxes[id](isMobile(id) ? mobileWidth : desktopWidth);
      return { id, label: LABELS[id], ...measure(title, box, probe) };
    });
  } finally {
    probe.remove();
  }
}

/** Where each page cuts the title off, or null until the fonts needed to tell are ready. */
export function useTitleFits(
  title: string,
  desktopWidth: number,
  mobileWidth: number,
): TitleFit[] | null {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const fonts = [400, 500].map((weight) => document.fonts.load(`${weight} 16px Roboto`));
    void Promise.allSettled(fonts).then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return useMemo(
    () => (ready && title.trim() ? measureAll(title.trim(), desktopWidth, mobileWidth) : null),
    [ready, title, desktopWidth, mobileWidth],
  );
}

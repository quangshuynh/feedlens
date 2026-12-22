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

/** Wraps text exactly as the simulation does, using the browser's own line breaking. */
function measure(title: string, box: TitleBox, probe: HTMLElement): Omit<TitleFit, 'id' | 'label'> {
  Object.assign(probe.style, {
    width: `${box.width}px`,
    font: `${box.fontWeight} ${box.fontSize}px/${box.lineHeight}px Roboto, Arial, sans-serif`,
  });
  const limit = box.lines * box.lineHeight + 1;
  const fits = (text: string) => {
    probe.textContent = text;
    return probe.offsetHeight <= limit;
  };
  if (fits(title)) return { fits: true, visible: title };
  return { fits: false, visible: longestFittingPrefix(title, (text) => fits(`${text}…`)) };
}

function measureAll(title: string, desktopWidth: number, mobileWidth: number): TitleFit[] {
  const probe = document.createElement('div');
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

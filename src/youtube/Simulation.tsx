import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '@fontsource/roboto-condensed/600.css';
import '@fontsource/roboto-condensed/700.css';
import './theme.css';
import type { ReactNode } from 'react';
import type { Surface } from '@/core/types';
import { Guide, Masthead, MiniGuide } from './desktop/Chrome';
import { ChannelPage, HomePage, SearchPage, SubscriptionsPage, WatchPage } from './desktop/pages';
import { desktopFrame } from './layout';
import m from './mobile/mobile.module.css';
import {
  BottomBar,
  MobileChannel,
  MobileHome,
  MobileSearch,
  MobileSubscriptions,
  MobileWatch,
  TopBar,
} from './mobile/pages';
import d from './desktop/desktop.module.css';
import { cx, distinctChannels } from './shared/helpers';
import s from './shared/shared.module.css';
import type { SimulationProps } from './types';
import { viewportHeight } from './viewports';

const DESKTOP_PAGES = {
  home: HomePage,
  search: SearchPage,
  suggested: WatchPage,
  channel: ChannelPage,
  subscriptions: SubscriptionsPage,
} satisfies Record<Surface, unknown>;

const MOBILE_PAGES = {
  home: MobileHome,
  search: MobileSearch,
  suggested: MobileWatch,
  channel: MobileChannel,
  subscriptions: MobileSubscriptions,
} satisfies Record<Surface, unknown>;

interface RootProps extends SimulationProps {
  /**
   * Height of a phone screen. The feed then scrolls between fixed bars, as it does on a phone.
   * Leave it out to lay out the whole page.
   */
  screenHeight?: number;
  /** Drawn above the page and scrolled with it. The simulation itself never uses this. */
  overlay?: ReactNode;
  /** A CSS filter for the page. The overlay stays unfiltered. */
  filter?: string;
}

function DesktopSimulation({ overlay, filter, ...props }: RootProps) {
  const frame = desktopFrame(props.viewport);
  const Page = DESKTOP_PAGES[props.surface];
  // The watch page tucks the guide away behind the menu button.
  const guide = props.surface === 'suggested' ? 0 : frame.guide;
  return (
    <div
      className="yt"
      data-yt-theme={props.theme}
      data-yt-device="desktop"
      style={{ width: frame.page }}
    >
      {/* Even a page with few videos fills the window. */}
      <div
        className={s.filtered}
        style={{ filter, minHeight: viewportHeight('desktop', props.viewport) }}
      >
        <Masthead
          query={props.surface === 'search' ? props.searchQuery : undefined}
          channel={props.channel}
        />
        <div className={d.body}>
          {guide === 240 && (
            <Guide
              surface={props.surface}
              channels={props.subscriptions ?? distinctChannels(props.items)}
            />
          )}
          {guide === 72 && <MiniGuide />}
          <div className={d.main}>
            <Page {...props} frame={frame} />
          </div>
        </div>
      </div>
      {overlay}
    </div>
  );
}

function MobileSimulation({ overlay, filter, screenHeight, ...props }: RootProps) {
  const Page = MOBILE_PAGES[props.surface];
  const scrolls = screenHeight !== undefined;
  return (
    <div
      className={cx('yt', m.screen)}
      data-yt-theme={props.theme}
      data-yt-device="mobile"
      style={{ width: props.viewport, height: screenHeight }}
    >
      <div className={s.filtered} style={{ filter }}>
        <TopBar {...props} />
      </div>
      <div
        className={cx(m.scroller, scrolls && m.scrolls)}
        data-yt-scroller
        {...(scrolls ? { tabIndex: 0, role: 'group', 'aria-label': 'Simulated phone screen' } : {})}
      >
        <div className={m.content}>
          <div className={cx(s.filtered, m.page)} style={{ filter }}>
            <Page {...props} />
          </div>
          {overlay}
        </div>
      </div>
      <div className={s.filtered} style={{ filter }}>
        <BottomBar />
      </div>
    </div>
  );
}

/** A YouTube page drawn at its natural size. The shell scales it to fit. */
export function Simulation(props: RootProps) {
  return props.device === 'desktop' ? (
    <DesktopSimulation {...props} />
  ) : (
    <MobileSimulation {...props} />
  );
}

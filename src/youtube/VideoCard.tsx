import type { Device, Surface, YouTubeTheme } from '@/core/types';
import { GridItem } from './desktop/Grid';
import { RelatedItem, SearchResult } from './desktop/pages';
import { cardWidth, desktopFrame, searchLayout, watchLayout } from './layout';
import { ChannelRow, FeedVideo } from './mobile/pages';
import './theme.css';
import { Thumb } from './shared/parts';
import s from './shared/shared.module.css';
import type { FeedItem } from './types';

interface VideoCardProps {
  item: FeedItem;
  surface: Surface;
  device: Device;
  theme: YouTubeTheme;
  viewport: number;
  hideTitles?: boolean;
  hideThumbnails?: boolean;
  filter?: string;
  /** Page background around the card, for showing it away from its page. */
  padding?: number;
}

/** A single video, exactly as it appears inside the full page. */
export function VideoCard({
  item,
  surface,
  device,
  theme,
  viewport,
  hideTitles,
  hideThumbnails,
  filter,
  padding = 0,
}: VideoCardProps) {
  const hidden = { hideTitles, hideThumbnails };
  const card = () => {
    if (device === 'mobile') {
      return surface === 'channel' ? (
        <ChannelRow item={item} {...hidden} />
      ) : (
        <FeedVideo item={item} {...hidden} />
      );
    }
    switch (surface) {
      case 'search': {
        const { thumbnailWidth } = searchLayout(desktopFrame(viewport));
        return <SearchResult item={item} index={0} thumbnailWidth={thumbnailWidth} {...hidden} />;
      }
      case 'suggested':
        return (
          <RelatedItem
            item={item}
            share={watchLayout(desktopFrame(viewport)).thumbnailShare}
            {...hidden}
          />
        );
      default:
        return <GridItem item={item} showChannel={surface !== 'channel'} {...hidden} />;
    }
  };
  return (
    <div
      className="yt"
      data-yt-theme={theme}
      data-yt-device={device}
      style={{ width: cardWidth(surface, device, viewport) + padding * 2 }}
    >
      <div className={s.filtered} style={{ filter, padding }}>
        <ul>{card()}</ul>
      </div>
    </div>
  );
}

interface VideoThumbnailProps {
  item: FeedItem;
  theme: YouTubeTheme;
  width: number;
  radius: number;
  filter?: string;
}

/** Only the thumbnail and its duration badge, at a size YouTube uses. */
export function VideoThumbnail({ item, theme, width, radius, filter }: VideoThumbnailProps) {
  return (
    <div className="yt" data-yt-theme={theme} style={{ width, background: 'none' }}>
      <div style={{ filter }}>
        <Thumb item={item} radius={radius} />
      </div>
    </div>
  );
}

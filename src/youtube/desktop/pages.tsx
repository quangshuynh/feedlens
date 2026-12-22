import {
  Bookmark,
  Captions,
  Forward,
  Maximize,
  Play,
  Search,
  Settings,
  Settings2,
  SquarePlay,
  ThumbsDown,
  ThumbsUp,
  Users,
  Volume2,
} from 'lucide-react';
import { formatAgeCompact, formatCompactCount, formatSubscribers } from '@/core/format';
import { channelLayout, homeGrid, searchLayout, watchLayout, type DesktopFrame } from '../layout';
import { MoreMark } from '../shared/icons';
import { conceal, cx, handleOf, placeholders } from '../shared/helpers';
import { Avatar, Chips, Counts, SkeletonLine, Thumb, Title, Verified } from '../shared/parts';
import type { FeedItem, SimulationProps } from '../types';
import s from './desktop.module.css';
import { VideoGrid } from './Grid';

type PageProps = SimulationProps & { frame: DesktopFrame };

const HOME_CHIPS = [
  'All',
  'Music',
  'Gaming',
  'Podcasts',
  'Live',
  'Cooking',
  'Cameras',
  'History',
  'Woodworking',
  'Documentaries',
  'Computers',
  'Recently uploaded',
  'Watched',
  'New to you',
];

export function HomePage({ frame, items, hideTitles, hideThumbnails }: PageProps) {
  return (
    <>
      <div className={s.homeChips}>
        <Chips labels={HOME_CHIPS} gap={12} />
      </div>
      <div className={s.homeGrid}>
        <VideoGrid
          layout={homeGrid(frame)}
          items={items}
          showChannel
          minRows={3}
          hideTitles={hideTitles}
          hideThumbnails={hideThumbnails}
        />
      </div>
    </>
  );
}

export function SubscriptionsPage({ frame, items, hideTitles, hideThumbnails }: PageProps) {
  return (
    <>
      <div className={s.pageHeading} aria-hidden="true">
        <span>Latest</span>
        <span className={s.pageAction}>All subscriptions</span>
      </div>
      <div className={s.homeGrid}>
        <VideoGrid
          layout={homeGrid(frame)}
          items={items}
          showChannel
          minRows={3}
          hideTitles={hideTitles}
          hideThumbnails={hideThumbnails}
        />
      </div>
    </>
  );
}

const SEARCH_CHIPS = ['All', 'Shorts', 'Unwatched', 'Videos', 'Recently uploaded', 'Live'];

/** Search shows one line of the description. These stand in for text FeedLens does not ask for. */
const OWN_DESCRIPTION = 'The first line of your description shows here, cut to fit one line.';
const OTHER_DESCRIPTIONS = [
  'Chapters, links and everything mentioned in this video are listed below.',
  'Thanks for watching. New videos most weeks, with sources and credits at the end.',
  'A closer look at the whole process, including the parts that did not go to plan.',
  'Filmed over several months. Questions and corrections are welcome in the comments.',
];

export function SearchResult({
  item,
  index,
  thumbnailWidth,
  hideTitles,
  hideThumbnails,
}: {
  item: FeedItem;
  index: number;
  thumbnailWidth: number;
  hideTitles?: boolean;
  hideThumbnails?: boolean;
}) {
  return (
    <li className={s.result} data-feed-id={item.id}>
      <div style={{ width: thumbnailWidth, flex: 'none' }}>
        <Thumb item={item} radius={12} hidden={hideThumbnails} />
      </div>
      <div className={s.resultText}>
        <Title className={s.resultTitle} lines={2} hidden={hideTitles}>
          {item.title}
        </Title>
        <div className={cx(s.small, hideTitles && conceal)}>
          <p>
            {formatCompactCount(item.views)} • {formatAgeCompact(item.age)}
          </p>
          <div className={s.resultChannel}>
            <Avatar name={item.channelName} url={item.avatarUrl} size={24} />
            <span>
              <bdi>{item.channelName}</bdi>
            </span>
            {item.verified && <Verified />}
          </div>
          <p className={s.oneLine}>
            {item.own ? OWN_DESCRIPTION : OTHER_DESCRIPTIONS[index % OTHER_DESCRIPTIONS.length]}
          </p>
        </div>
      </div>
      <span className={s.resultMenu}>
        <MoreMark />
      </span>
    </li>
  );
}

export function SearchPage({ frame, items, hideTitles, hideThumbnails }: PageProps) {
  const { width, thumbnailWidth } = searchLayout(frame);
  return (
    <div className={s.searchPage} style={{ width }}>
      <div className={s.searchTools} aria-hidden="true">
        <Chips labels={SEARCH_CHIPS} gap={8} />
        <span className={s.filters}>
          Filters
          <Settings2 size={24} />
        </span>
      </div>
      <ul className={s.searchList}>
        {items.map((item, index) => (
          <SearchResult
            key={item.id}
            item={item}
            index={index}
            thumbnailWidth={thumbnailWidth}
            hideTitles={hideTitles}
            hideThumbnails={hideThumbnails}
          />
        ))}
        {placeholders(4 - items.length, (index) => (
          <li key={`placeholder-${index}`} className={s.result} aria-hidden="true">
            <div style={{ width: thumbnailWidth, flex: 'none' }}>
              <Thumb radius={12} />
            </div>
            <div
              className={s.resultText}
              style={{ display: 'grid', gap: 10, alignContent: 'start', paddingTop: 6 }}
            >
              <SkeletonLine width="80%" height={18} />
              <SkeletonLine width="30%" />
              <SkeletonLine width="45%" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RelatedItem({
  item,
  share,
  hideTitles,
  hideThumbnails,
}: {
  item?: FeedItem;
  share: number;
  hideTitles?: boolean;
  hideThumbnails?: boolean;
}) {
  return (
    <li className={s.relatedItem} data-feed-id={item?.id} aria-hidden={!item}>
      <div style={{ width: `${share * 100}%`, flex: 'none' }}>
        <Thumb item={item} radius={8} inset={4} hidden={hideThumbnails} />
      </div>
      {item ? (
        <div className={s.relatedText}>
          <Title className={s.relatedTitle} lines={3} ownDirection hidden={hideTitles}>
            {item.title}
          </Title>
          <div className={cx(s.small, hideTitles && conceal)}>
            <div className={s.channelLine}>
              <span>
                <bdi>{item.channelName}</bdi>
              </span>
              {item.verified && <Verified />}
            </div>
            <Counts item={item} className={s.relatedCounts} />
          </div>
        </div>
      ) : (
        <div className={s.relatedText} style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
          <SkeletonLine width="95%" />
          <SkeletonLine width="70%" />
          <SkeletonLine width="50%" height={10} />
        </div>
      )}
    </li>
  );
}

function Player({ stillUrl }: { stillUrl?: string | null }) {
  return (
    <div className={s.player}>
      {stillUrl && <img src={stillUrl} alt="" draggable={false} />}
      <div className={s.controls}>
        <div className={s.progress} />
        <div className={s.controlRow}>
          <span className={s.control}>
            <Play size={22} fill="currentColor" />
          </span>
          <span className={s.control}>
            <Volume2 size={22} />
          </span>
          <span className={s.control} style={{ padding: '0 16px' }}>
            4:12 / 13:08
          </span>
          <span className={cx(s.control, s.controlGroup)}>
            <Captions size={22} />
            <Settings size={22} />
            <Maximize size={22} />
          </span>
        </div>
      </div>
    </div>
  );
}

export function WatchPage({ frame, items, nowPlayingUrl, hideTitles, hideThumbnails }: PageProps) {
  const layout = watchLayout(frame);
  return (
    <div className={cx(s.watch, layout.columns === 1 && s.watchNarrow)}>
      <div style={{ width: layout.primary, flex: 'none' }} aria-hidden="true">
        <Player stillUrl={nowPlayingUrl} />
        <p className={s.watchTitle}>The video someone is already watching</p>
        <div className={s.ownerRow}>
          <div className={s.owner}>
            <Avatar name="Now playing" url={null} size={40} />
            <div>
              <div className={s.ownerName}>Another channel</div>
              <div className={s.small}>1.24M subscribers</div>
            </div>
            <span className={s.subscribe}>Subscribe</span>
          </div>
          <div className={s.actions}>
            <span className={cx(s.action, s.likes)}>
              <ThumbsUp size={22} />
              18K
              <i />
              <ThumbsDown size={22} />
            </span>
            <span className={s.action}>
              <Forward size={22} />
            </span>
            <span className={s.action}>
              <Bookmark size={22} />
            </span>
            <span className={s.action}>
              <MoreMark horizontal />
            </span>
          </div>
        </div>
        <div className={s.description}>
          <p>
            <b>412K views&nbsp; 5d ago</b>
          </p>
          <p>Your video competes for the next click in the column beside this one.</p>
        </div>
        {layout.columns === 2 && (
          <div className={s.comments}>
            <p className={s.watchTitle}>1,204 Comments</p>
            {[82, 64, 90, 56, 74].map((width) => (
              <div key={width} className={s.comment}>
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: 'var(--yt-skeleton)',
                  }}
                />
                <div>
                  <SkeletonLine width={140} height={12} />
                  <SkeletonLine width={`${width}%`} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <ul className={s.related} style={{ width: layout.secondary }}>
        {items.map((item) => (
          <RelatedItem
            key={item.id}
            item={item}
            share={layout.thumbnailShare}
            hideTitles={hideTitles}
            hideThumbnails={hideThumbnails}
          />
        ))}
        {placeholders(7 - items.length, (index) => (
          <RelatedItem key={`placeholder-${index}`} share={layout.thumbnailShare} />
        ))}
      </ul>
    </div>
  );
}

const CHANNEL_TABS = ['Home', 'Videos', 'Shorts', 'Live', 'Playlists', 'Posts'];

export function ChannelPage({ frame, items, channel, hideTitles, hideThumbnails }: PageProps) {
  const layout = channelLayout(frame);
  return (
    <div className={s.channel}>
      <div className={s.channelHeader} style={{ width: layout.headerWidth }}>
        <Avatar name={channel.name} url={channel.avatarUrl} size={160} />
        <div>
          <div className={s.channelName}>
            <bdi>{channel.name}</bdi>
            {channel.verified && <Verified size={22} />}
          </div>
          <div className={s.channelMeta}>
            <span>{handleOf(channel.name)}</span>
            <span>
              <Users size={14} />
              {formatSubscribers(channel.subscribers)}
            </span>
            <span>
              <SquarePlay size={14} />
              {formatCompactCount(items.length)}
            </span>
          </div>
          <p className={s.channelAbout}>
            More about this channel <b>...more</b>
          </p>
          <span className={s.subscribe}>Subscribe</span>
        </div>
      </div>
      <div className={s.tabs} aria-hidden="true">
        <div className={s.tabRow} style={{ width: layout.headerWidth }}>
          {CHANNEL_TABS.map((tab) => (
            <span key={tab} className={cx(s.tab, tab === 'Videos' && s.tabActive)}>
              {tab}
            </span>
          ))}
          <span className={s.tabSearch}>
            <Search size={24} />
          </span>
        </div>
      </div>
      <div className={s.channelVideos} style={{ width: layout.width }}>
        <div className={s.chipRow}>
          <Chips labels={['Latest', 'Popular', 'Oldest']} gap={8} />
        </div>
        <VideoGrid
          layout={layout.grid}
          items={items}
          showChannel={false}
          minRows={3}
          hideTitles={hideTitles}
          hideThumbnails={hideThumbnails}
        />
      </div>
    </div>
  );
}

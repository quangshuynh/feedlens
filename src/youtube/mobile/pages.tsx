import {
  Bell,
  CircleUserRound,
  Forward,
  House,
  Mic,
  Search,
  Settings2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { formatAgeLong, formatSubscribers, formatViewsLong, plural } from '@/core/format';
import { MoreMark, ShortsMark, SubscriptionsMark } from '../shared/icons';
import { conceal, cx, distinctChannels, handleOf, placeholders } from '../shared/helpers';
import { Avatar, BrandSlot, Chips, SkeletonLine, Thumb, Title, Verified } from '../shared/parts';
import type { FeedItem, SimulationProps } from '../types';
import s from './mobile.module.css';

function BarButton({ children }: { children: ReactNode }) {
  return <span className={s.barButton}>{children}</span>;
}

export function TopBar({ surface, searchQuery, channel }: SimulationProps) {
  if (surface === 'search') {
    return (
      <div className={s.topBar} aria-hidden="true">
        <BrandSlot wordmark={false} />
        <span className={s.pill}>
          <span>{searchQuery || 'Search'}</span>
          <Settings2 size={24} />
        </span>
        <span className={s.round}>
          <Mic size={24} />
        </span>
        <BarButton>
          <MoreMark />
        </BarButton>
      </div>
    );
  }
  if (surface === 'channel') {
    return (
      <div className={s.topBar} aria-hidden="true">
        <BrandSlot wordmark={false} />
        <span className={s.barTitle}>
          <bdi>{channel.name}</bdi>
        </span>
        <BarButton>
          <Search size={24} />
        </BarButton>
        <BarButton>
          <MoreMark />
        </BarButton>
      </div>
    );
  }
  return (
    <div className={cx(s.topBar, surface === 'suggested' && s.watchBar)} aria-hidden="true">
      <BrandSlot />
      <span className={s.spacer} />
      {surface !== 'suggested' && (
        <BarButton>
          <Bell size={24} />
        </BarButton>
      )}
      <BarButton>
        <Search size={24} />
      </BarButton>
      <BarButton>
        <MoreMark />
      </BarButton>
    </div>
  );
}

export function BottomBar() {
  const destinations: [string, ReactNode][] = [
    ['Home', <House key="home" size={24} />],
    ['Shorts', <ShortsMark key="shorts" />],
    ['Subscriptions', <SubscriptionsMark key="subscriptions" />],
    ['You', <CircleUserRound key="you" size={24} />],
  ];
  return (
    <div className={s.bottomBar} aria-hidden="true">
      {destinations.map(([label, icon]) => (
        <span key={label} className={s.destination}>
          {icon}
          {label}
        </span>
      ))}
    </div>
  );
}

type Hidden = Pick<SimulationProps, 'hideTitles' | 'hideThumbnails'>;

export function FeedVideo({ item, hideTitles, hideThumbnails }: Hidden & { item: FeedItem }) {
  return (
    <li className={s.item} data-feed-id={item.id}>
      <Thumb item={item} radius={0} hidden={hideThumbnails} />
      <div className={s.details}>
        <span className={cx(hideTitles && conceal)}>
          <Avatar name={item.channelName} url={item.avatarUrl} size={40} />
        </span>
        <div className={s.text}>
          <Title className={s.title} lines={2} hidden={hideTitles}>
            {item.title}
          </Title>
          <p className={cx(s.byline, hideTitles && conceal)}>
            <bdi>{item.channelName}</bdi> • {formatViewsLong(item.views)} •{' '}
            {formatAgeLong(item.age)}
          </p>
        </div>
        <span className={s.menu}>
          <MoreMark />
        </span>
      </div>
    </li>
  );
}

function FeedPlaceholder() {
  return (
    <li className={s.item} aria-hidden="true">
      <Thumb radius={0} />
      <div className={s.details}>
        <span
          style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--yt-skeleton)' }}
        />
        <div className={s.text} style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
          <SkeletonLine width="85%" />
          <SkeletonLine width="50%" height={12} />
        </div>
        <span className={s.menu} />
      </div>
    </li>
  );
}

function Feed({
  items,
  compact,
  ...hidden
}: Hidden & { items: readonly FeedItem[]; compact?: boolean }) {
  return (
    <ul className={cx(compact && s.compact)}>
      {items.map((item) => (
        <FeedVideo key={item.id} item={item} {...hidden} />
      ))}
      {placeholders(3 - items.length, (index) => (
        <FeedPlaceholder key={`placeholder-${index}`} />
      ))}
    </ul>
  );
}

export function MobileHome({ items, hideTitles, hideThumbnails }: SimulationProps) {
  return (
    <>
      <div className={s.chipRow}>
        <Chips labels={['All', 'Music', 'Gaming', 'Podcasts', 'Live', 'Cameras']} gap={8} />
      </div>
      <Feed items={items} hideTitles={hideTitles} hideThumbnails={hideThumbnails} />
    </>
  );
}

export function MobileSearch({ items, hideTitles, hideThumbnails }: SimulationProps) {
  return <Feed items={items} hideTitles={hideTitles} hideThumbnails={hideThumbnails} />;
}

export function MobileSubscriptions({
  items,
  subscriptions,
  hideTitles,
  hideThumbnails,
}: SimulationProps) {
  return (
    <>
      <div className={s.channels} aria-hidden="true">
        {(subscriptions ?? distinctChannels(items)).slice(0, 7).map((channel) => (
          <div key={channel.name} className={s.channelTile}>
            <Avatar name={channel.name} url={channel.avatarUrl} size={48} />
            <p>
              <bdi>{channel.name}</bdi>
            </p>
          </div>
        ))}
      </div>
      <div className={s.chipRow}>
        <Chips labels={['All', 'Today', 'Videos', 'Shorts', 'Live', 'Posts']} gap={8} />
      </div>
      <Feed items={items} hideTitles={hideTitles} hideThumbnails={hideThumbnails} />
    </>
  );
}

export function MobileWatch({ items, nowPlayingUrl, hideTitles, hideThumbnails }: SimulationProps) {
  return (
    <>
      <div aria-hidden="true">
        <div className={s.player}>
          {nowPlayingUrl && <img src={nowPlayingUrl} alt="" draggable={false} />}
          <div className={s.progress} />
        </div>
        <div className={s.watchInfo}>
          <p className={s.watchTitle}>The video someone is already watching</p>
          <p className={s.watchMeta}>
            <b>@anotherchannel</b>&ensp;18K likes&ensp;412K views&ensp;5d ago&ensp;<b>more</b>
          </p>
          <div className={s.watchActions}>
            <Avatar name="Now playing" url={null} size={32} />
            <span className={s.subscribe}>Subscribe</span>
            <span className={s.icons}>
              <ThumbsUp size={24} />
              <ThumbsDown size={24} />
              <Forward size={24} />
              <MoreMark horizontal />
            </span>
          </div>
          <div className={s.commentBox}>
            Comments 1.2K
            <div>
              <span
                style={{
                  flex: 'none',
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'var(--yt-skeleton)',
                }}
              />
              <SkeletonLine width="80%" />
            </div>
          </div>
        </div>
      </div>
      <Feed items={items} compact hideTitles={hideTitles} hideThumbnails={hideThumbnails} />
    </>
  );
}

export function ChannelRow({ item, hideTitles, hideThumbnails }: Hidden & { item: FeedItem }) {
  return (
    <li className={s.row} data-feed-id={item.id}>
      <div className={s.rowThumb}>
        <Thumb item={item} radius={8} inset={4} hidden={hideThumbnails} />
      </div>
      <div className={s.rowText}>
        <Title className={s.title} lines={3} hidden={hideTitles}>
          {item.title}
        </Title>
        <p className={cx(s.rowMeta, hideTitles && conceal)}>
          <span>{formatViewsLong(item.views)}</span>
          <span>{formatAgeLong(item.age)}</span>
        </p>
      </div>
      <span className={s.rowMenu}>
        <MoreMark />
      </span>
    </li>
  );
}

export function MobileChannel({ items, channel, hideTitles, hideThumbnails }: SimulationProps) {
  return (
    <>
      <div className={s.channelHeader}>
        <div className={s.identity}>
          <Avatar name={channel.name} url={channel.avatarUrl} size={72} />
          <div>
            <div className={s.channelName}>
              <bdi>{channel.name}</bdi>
              {channel.verified && <Verified size={16} />}
            </div>
            <p className={s.handle}>{handleOf(channel.name)}</p>
            <p className={s.channelMeta}>
              {formatSubscribers(channel.subscribers)} {plural(channel.subscribers, 'subscriber')} •{' '}
              {items.length} {plural(items.length, 'video')}
            </p>
          </div>
        </div>
        <p className={s.about}>
          More about this channel <b>...more</b>
        </p>
        <p className={s.wideSubscribe}>Subscribe</p>
      </div>
      <div className={s.tabs} aria-hidden="true">
        {['Home', 'Videos', 'Shorts', 'Live', 'Playlists', 'Posts'].map((tab) => (
          <span key={tab} className={cx(s.tab, tab === 'Videos' && s.tabActive)}>
            {tab}
          </span>
        ))}
      </div>
      <div className={s.channelChips}>
        <Chips labels={['Latest', 'Popular', 'Oldest']} gap={8} />
      </div>
      <ul>
        {items.map((item) => (
          <ChannelRow
            key={item.id}
            item={item}
            hideTitles={hideTitles}
            hideThumbnails={hideThumbnails}
          />
        ))}
        {placeholders(4 - items.length, (index) => (
          <li key={`placeholder-${index}`} className={s.row} aria-hidden="true">
            <div className={s.rowThumb}>
              <Thumb radius={8} />
            </div>
            <div className={s.rowText} style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
              <SkeletonLine width="90%" />
              <SkeletonLine width="60%" />
            </div>
            <span className={s.rowMenu} />
          </li>
        ))}
      </ul>
    </>
  );
}

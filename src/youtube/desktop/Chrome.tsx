import {
  Bell,
  CircleUserRound,
  Clock,
  History,
  House,
  ListVideo,
  Menu,
  Mic,
  Plus,
  Search,
  ThumbsUp,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { Surface } from '@/core/types';
import { ShortsMark, SubscriptionsMark } from '../shared/icons';
import { cx } from '../shared/helpers';
import { Avatar, BrandSlot } from '../shared/parts';
import type { SimulatedChannel, SubscribedChannel } from '../types';
import s from './desktop.module.css';

export function Masthead({ query, channel }: { query?: string; channel: SimulatedChannel }) {
  return (
    <div className={s.masthead} aria-hidden="true">
      <div className={s.start}>
        <span className={s.iconButton}>
          <Menu size={24} />
        </span>
        <BrandSlot />
      </div>
      <div className={s.center}>
        <div className={cx(s.search, !query && s.placeholder)}>{query || 'Search'}</div>
        <span className={s.searchButton}>
          <Search size={24} />
        </span>
        <span className={cx(s.iconButton, s.mic)}>
          <Mic size={24} />
        </span>
      </div>
      <div className={s.end}>
        <span className={s.create}>
          <Plus size={24} />
          Create
        </span>
        <span className={s.iconButton}>
          <Bell size={24} />
        </span>
        <span className={s.iconButton}>
          <Avatar name={channel.name} url={channel.avatarUrl} size={32} />
        </span>
      </div>
    </div>
  );
}

function GuideItem({ icon, label, active }: { icon: ReactNode; label: string; active?: boolean }) {
  return (
    <div className={cx(s.guideItem, active && s.guideActive)}>
      {icon}
      <span>
        <bdi>{label}</bdi>
      </span>
    </div>
  );
}

interface GuideProps {
  surface: Surface;
  channels: readonly SubscribedChannel[];
}

export function Guide({ surface, channels }: GuideProps) {
  return (
    <div className={s.guide} aria-hidden="true">
      <div className={s.guideSection}>
        <GuideItem icon={<House size={24} />} label="Home" active={surface === 'home'} />
        <GuideItem icon={<ShortsMark />} label="Shorts" />
        <GuideItem
          icon={<SubscriptionsMark />}
          label="Subscriptions"
          active={surface === 'subscriptions'}
        />
      </div>
      <div className={s.guideSection}>
        <div className={s.guideHeading}>Subscriptions</div>
        {channels.slice(0, 6).map((channel) => (
          <GuideItem
            key={channel.name}
            icon={<Avatar name={channel.name} url={channel.avatarUrl} size={24} />}
            label={channel.name}
          />
        ))}
      </div>
      <div className={s.guideSection}>
        <div className={s.guideHeading}>You</div>
        <GuideItem icon={<History size={24} />} label="History" />
        <GuideItem icon={<ListVideo size={24} />} label="Playlists" />
        <GuideItem icon={<Clock size={24} />} label="Watch later" />
        <GuideItem icon={<ThumbsUp size={24} />} label="Liked videos" />
      </div>
    </div>
  );
}

export function MiniGuide() {
  const entries: [string, ReactNode][] = [
    ['Home', <House key="home" size={24} />],
    ['Shorts', <ShortsMark key="shorts" />],
    ['Subscriptions', <SubscriptionsMark key="subscriptions" />],
    ['You', <CircleUserRound key="you" size={24} />],
  ];
  return (
    <div className={s.miniGuide} aria-hidden="true">
      {entries.map(([label, icon]) => (
        <div key={label} className={s.miniItem}>
          {icon}
          {label}
        </div>
      ))}
    </div>
  );
}

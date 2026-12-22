import type { GridLayout } from '../layout';
import { MoreMark } from '../shared/icons';
import { conceal, cx, placeholders } from '../shared/helpers';
import { Avatar, Counts, SkeletonLine, Thumb, Title, Verified } from '../shared/parts';
import type { FeedItem } from '../types';
import s from './desktop.module.css';

interface GridItemProps {
  item: FeedItem;
  /** The channel page leaves out the avatar and channel name. */
  showChannel: boolean;
  hideTitles?: boolean;
  hideThumbnails?: boolean;
}

export function GridItem({ item, showChannel, hideTitles, hideThumbnails }: GridItemProps) {
  return (
    <li data-feed-id={item.id}>
      <Thumb item={item} radius={12} hidden={hideThumbnails} />
      <div className={s.details}>
        {showChannel && (
          <span className={cx(hideTitles && conceal)}>
            <Avatar name={item.channelName} url={item.avatarUrl} size={36} />
          </span>
        )}
        <div className={cx(s.text, showChannel && s.withAvatar)}>
          <Title
            className={cx(s.gridTitle, !showChannel && s.plainTitle)}
            lines={2}
            ownDirection
            hidden={hideTitles}
          >
            {item.title}
          </Title>
          <div className={cx(s.secondary, hideTitles && conceal)}>
            {showChannel && (
              <div className={s.channelLine}>
                <span>
                  <bdi>{item.channelName}</bdi>
                </span>
                {item.verified && <Verified />}
              </div>
            )}
            <Counts item={item} />
          </div>
        </div>
        <span className={s.menu}>
          <MoreMark />
        </span>
      </div>
    </li>
  );
}

function GridPlaceholder({ showChannel }: { showChannel: boolean }) {
  return (
    <li aria-hidden="true">
      <Thumb radius={12} />
      <div className={s.details}>
        {showChannel && (
          <span
            style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--yt-skeleton)' }}
          />
        )}
        <div
          className={cx(s.text, showChannel && s.withAvatar)}
          style={{ display: 'grid', gap: 8, alignContent: 'start', paddingTop: 4 }}
        >
          <SkeletonLine width="90%" />
          <SkeletonLine width="55%" />
        </div>
      </div>
    </li>
  );
}

interface VideoGridProps {
  layout: GridLayout;
  items: readonly FeedItem[];
  showChannel: boolean;
  hideTitles?: boolean;
  hideThumbnails?: boolean;
  minRows: number;
}

export function VideoGrid({ layout, items, showChannel, minRows, ...hidden }: VideoGridProps) {
  const slots = Math.max(
    layout.columns * minRows,
    Math.ceil(items.length / layout.columns) * layout.columns,
  );
  return (
    <ul
      className={s.grid}
      style={{
        width: layout.width,
        gridTemplateColumns: `repeat(${layout.columns}, ${layout.itemWidth}px)`,
        columnGap: layout.gap,
        rowGap: layout.rowGap,
      }}
    >
      {items.map((item) => (
        <GridItem key={item.id} item={item} showChannel={showChannel} {...hidden} />
      ))}
      {/* A real feed never ends mid-row, so only blank projects show placeholders. */}
      {items.length < layout.columns * minRows &&
        placeholders(slots - items.length, (index) => (
          <GridPlaceholder key={`placeholder-${index}`} showChannel={showChannel} />
        ))}
    </ul>
  );
}

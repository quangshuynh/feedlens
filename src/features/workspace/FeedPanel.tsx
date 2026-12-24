import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import {
  ArrowDown,
  ArrowUp,
  Ellipsis,
  ImagePlus,
  LibraryBig,
  Link2,
  Plus,
  RectangleHorizontal,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { composeFeed, OWN_VIDEO } from '@/core/feed';
import { activeVariation } from '@/core/project';
import type { Project } from '@/core/types';
import { IMAGE_ACCEPT, imageFilesFrom } from '@/media/ingest';
import {
  addBlankVideo,
  addVideosFromImages,
  moveInFeed,
  removeListed,
  shuffleSurrounding,
} from '@/state/actions';
import { listKeyFor } from '@/state/feed';
import { useImageUrls } from '@/state/images';
import { announce } from '@/state/notices';
import { selectVideo, useStudio } from '@/state/studio';
import { Brackets } from '@/ui/Brackets';
import { Button, IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Menu, MenuItem, MenuSeparator } from '@/ui/Menu';
import { revealInList } from '@/ui/reveal';
import s from './FeedPanel.module.css';
import { setSession } from './session';
import { keyboardMove, sortStyle, useSortSensors } from './sorting';

interface RowProps {
  id: string;
  index: number;
  count: number;
  title: string;
  detail: string;
  url: string | null | undefined;
  selected: boolean;
}

function moveRow(title: string, from: number, to: number) {
  moveInFeed(from, to);
  announce(`${title} is now number ${to + 1} in the feed`);
}

function Row({ id, index, count, title, detail, url, selected }: RowProps) {
  const own = id === OWN_VIDEO;
  const { setNodeRef, listeners, ...sortable } = useSortable({ id });
  const item = useRef<HTMLLIElement | null>(null);

  // Videos are also chosen on the simulated page. On a phone, this finds the place in the list
  // again when it comes back from the details.
  useEffect(() => {
    if (selected) revealInList(item.current);
  }, [selected]);

  const open = () => {
    selectVideo(id);
    setSession({ tab: 'edit', drawerOpen: false });
  };
  return (
    <li
      ref={(node) => {
        item.current = node;
        setNodeRef(node);
      }}
      className={cx(s.row, own && s.own, selected && s.selected, sortable.isDragging && s.dragging)}
      style={sortStyle(sortable, 'y')}
      {...listeners}
    >
      <button
        type="button"
        className={s.open}
        aria-current={selected ? 'true' : undefined}
        onClick={open}
        onKeyDown={(event) => {
          const offset = keyboardMove(event, 'ArrowUp', 'ArrowDown');
          if (offset === 0) return;
          event.preventDefault();
          const target = index + offset;
          if (target >= 0 && target < count) moveRow(title, index, target);
        }}
      >
        <span className={s.number}>{index + 1}</span>
        <span className={s.picture}>
          {url && <img src={url} alt="" draggable={false} loading="lazy" />}
          {own && <Brackets gap={3} arm={8} weight={1.5} />}
        </span>
        <span className={s.text}>
          <span className={s.title} dir="auto">
            {title}
          </span>
          <span className={s.detail} dir="auto">
            {detail}
          </span>
        </span>
      </button>
      <Menu
        align="end"
        trigger={
          <IconButton
            size="small"
            className={s.more}
            label={`Options for ${title}`}
            icon={<Ellipsis size={16} />}
          />
        }
      >
        <MenuItem
          icon={<ArrowUp size={16} />}
          shortcut="alt+up"
          disabled={index === 0}
          onSelect={() => moveRow(title, index, index - 1)}
        >
          Move up
        </MenuItem>
        <MenuItem
          icon={<ArrowDown size={16} />}
          shortcut="alt+down"
          disabled={index === count - 1}
          onSelect={() => moveRow(title, index, index + 1)}
        >
          Move down
        </MenuItem>
        {!own && (
          <>
            <MenuSeparator />
            <MenuItem danger icon={<Trash2 size={16} />} onSelect={() => removeListed(id)}>
              Remove
            </MenuItem>
          </>
        )}
      </Menu>
    </li>
  );
}

function AddVideo() {
  const files = useRef<HTMLInputElement>(null);
  return (
    <>
      <Menu
        side="top"
        trigger={
          <Button className={s.add} icon={<Plus size={16} />}>
            Add video
          </Button>
        }
      >
        <MenuItem icon={<ImagePlus size={16} />} onSelect={() => files.current?.click()}>
          From images
        </MenuItem>
        <MenuItem icon={<Link2 size={16} />} onSelect={() => setSession({ importLinks: '' })}>
          From YouTube links
        </MenuItem>
        <MenuItem
          icon={<RectangleHorizontal size={16} />}
          onSelect={() => {
            addBlankVideo();
            // It is empty, so the place to fill it in comes next.
            setSession({ tab: 'edit', drawerOpen: false });
          }}
        >
          Blank video
        </MenuItem>
      </Menu>
      {/* Outside the menu, because the menu is gone by the time a file has been chosen. */}
      <input
        ref={files}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        data-testid="surrounding-images"
        onChange={(event) => {
          const chosen = [...(event.target.files ?? [])];
          event.target.value = '';
          void addVideosFromImages(chosen);
        }}
      />
    </>
  );
}

interface FeedPanelProps {
  project: Project;
  /** Given where the panel covers the page and can be closed. */
  onClose?: () => void;
  /** Something that belongs to the panel itself, such as the handle that resizes it. */
  children?: ReactNode;
}

/** Everything in the simulated feed, in order, with the creator's video among it. */
export function FeedPanel({ project, onClose, children }: FeedPanelProps) {
  const selectedId = useStudio((state) => state.selectedId);
  const [over, setOver] = useState(false);
  const sensors = useSortSensors();
  const listKey = listKeyFor(project.view.surface);
  const list = project.doc[listKey];
  const variation = activeVariation(project);

  const rows = composeFeed(list).map((slot) =>
    slot.kind === 'own'
      ? {
          id: OWN_VIDEO,
          title: variation.title.trim() || 'Your video',
          detail: `Yours, variation ${variation.name}`,
          thumbnail: variation.thumbnail?.ref ?? null,
        }
      : {
          id: slot.video.id,
          title: slot.video.title.trim() || 'Untitled video',
          detail: listKey === 'uploads' ? 'Earlier upload' : slot.video.channel.name,
          thumbnail: slot.video.thumbnail,
        },
  );
  const urlOf = useImageUrls(rows.map(({ thumbnail }) => thumbnail));

  const onDragEnd = ({ active, over: target }: DragEndEvent) => {
    const from = rows.findIndex(({ id }) => id === active.id);
    const to = rows.findIndex(({ id }) => id === target?.id);
    const row = rows[from];
    if (row && to >= 0 && from !== to) moveRow(row.title, from, to);
  };

  const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');

  return (
    <section
      className={cx(s.panel, over && s.over)}
      aria-label="Feed"
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(event) => {
        setOver(false);
        const images = imageFilesFrom(event.dataTransfer);
        if (images.length === 0) return;
        // Images dropped on this list surround the creator's video instead of replacing it.
        event.preventDefault();
        event.stopPropagation();
        void addVideosFromImages(images);
      }}
    >
      <header className={s.head}>
        <h2>{listKey === 'uploads' ? 'Channel uploads' : 'Feed'}</h2>
        <div className={s.actions}>
          <IconButton
            label="Shuffle the other videos"
            icon={<Shuffle size={16} />}
            disabled={list.videos.length < 2}
            onClick={shuffleSurrounding}
          />
          <IconButton
            label="Collections"
            icon={<LibraryBig size={17} />}
            onClick={() => setSession({ collectionsOpen: true })}
          />
          {onClose && (
            <IconButton label="Close" tooltip={false} icon={<X size={18} />} onClick={onClose} />
          )}
        </div>
      </header>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={rows} strategy={verticalListSortingStrategy}>
          <ol className={s.rows}>
            {rows.map(({ id, title, detail, thumbnail }, index) => (
              <Row
                key={id}
                id={id}
                index={index}
                count={rows.length}
                title={title}
                detail={detail}
                url={urlOf(thumbnail)}
                selected={selectedId === id}
              />
            ))}
          </ol>
          {list.videos.length === 0 && (
            <div className={s.empty}>
              <p>
                {listKey === 'uploads'
                  ? 'Add a few of your earlier uploads to see how this one fits your channel.'
                  : 'Your video is alone here. Add the videos it will compete with, or start from a collection.'}
              </p>
              <Button onClick={() => setSession({ collectionsOpen: true })}>
                Browse collections
              </Button>
            </div>
          )}
        </SortableContext>
      </DndContext>
      <footer className={s.foot}>
        <AddVideo />
      </footer>
      {over && <p className={s.drop}>Add as competing videos</p>}
      {children}
    </section>
  );
}

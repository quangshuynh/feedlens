import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core';
import { horizontalListSortingStrategy, SortableContext, useSortable } from '@dnd-kit/sortable';
import { ArrowLeft, ArrowRight, Copy, Ellipsis, PencilLine, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { activeVariation } from '@/core/project';
import type { Project, Variation } from '@/core/types';
import {
  addThumbnails,
  addVariation,
  copyVariation,
  deleteVariation,
  renameVariation,
  reorderVariations,
  showVariation,
} from '@/state/actions';
import { useImageUrls } from '@/state/images';
import { announce } from '@/state/notices';
import { Brackets } from '@/ui/Brackets';
import { IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Menu, MenuItem, MenuSeparator } from '@/ui/Menu';
import s from './Filmstrip.module.css';
import { FileButton } from './ImagePicker';
import { keyboardMove, sortStyle, useSortSensors } from './sorting';

interface FrameProps {
  variation: Variation;
  index: number;
  count: number;
  active: boolean;
  url: string | null | undefined;
}

function move(variation: Variation, from: number, to: number) {
  reorderVariations(from, to);
  announce(`Variation ${variation.name} is now number ${to + 1}`);
}

function Frame({ variation, index, count, active, url }: FrameProps) {
  const [renaming, setRenaming] = useState(false);
  const { setNodeRef, listeners, ...sortable } = useSortable({
    id: variation.id,
    disabled: renaming,
  });
  const item = useRef<HTMLLIElement | null>(null);
  const title = variation.title.trim() || 'No title yet';

  useEffect(() => {
    if (active) item.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active]);

  return (
    <li
      ref={(node) => {
        item.current = node;
        setNodeRef(node);
      }}
      className={cx(s.frame, active && s.active, sortable.isDragging && s.dragging)}
      style={sortStyle(sortable, 'x')}
      {...listeners}
    >
      <button
        type="button"
        className={s.open}
        aria-label={`Variation ${variation.name}: ${title}`}
        aria-current={active ? 'true' : undefined}
        onClick={() => showVariation(variation.id)}
        onKeyDown={(event) => {
          const offset = keyboardMove(event, 'ArrowLeft', 'ArrowRight');
          const target = index + offset;
          if (offset === 0 || target < 0 || target >= count) return;
          event.preventDefault();
          move(variation, index, target);
        }}
      >
        <span className={s.picture}>
          {url ? <img src={url} alt="" draggable={false} /> : <span className={s.blank} />}
          {active && <Brackets gap={4} arm={10} weight={2} />}
        </span>
      </button>
      <div className={s.caption}>
        {renaming ? (
          <input
            className={s.rename}
            aria-label="Variation name"
            defaultValue={variation.name}
            maxLength={40}
            ref={(input) => input?.focus()}
            onFocus={(event) => event.target.select()}
            onBlur={(event) => {
              renameVariation(variation.id, event.target.value);
              setRenaming(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
              if (event.key === 'Escape') setRenaming(false);
            }}
          />
        ) : (
          <span className={s.name} onDoubleClick={() => setRenaming(true)}>
            {variation.name}
          </span>
        )}
        <Menu
          side="top"
          align="end"
          trigger={
            <IconButton
              className={s.more}
              label={`Options for variation ${variation.name}`}
              icon={<Ellipsis size={16} />}
            />
          }
        >
          <MenuItem icon={<PencilLine size={16} />} onSelect={() => setRenaming(true)}>
            Rename
          </MenuItem>
          <MenuItem icon={<Copy size={16} />} onSelect={() => copyVariation(variation.id)}>
            Duplicate
          </MenuItem>
          <MenuItem
            icon={<ArrowLeft size={16} />}
            shortcut="alt+left"
            disabled={index === 0}
            onSelect={() => move(variation, index, index - 1)}
          >
            Move left
          </MenuItem>
          <MenuItem
            icon={<ArrowRight size={16} />}
            shortcut="alt+right"
            disabled={index === count - 1}
            onSelect={() => move(variation, index, index + 1)}
          >
            Move right
          </MenuItem>
          <MenuSeparator />
          <MenuItem
            danger
            icon={<Trash2 size={16} />}
            disabled={count === 1}
            onSelect={() => deleteVariation(variation)}
          >
            Delete
          </MenuItem>
        </Menu>
      </div>
    </li>
  );
}

/** The variations as a contact strip. The bracketed frame is the one on the stage. */
export function Filmstrip({ project }: { project: Project }) {
  const { variations } = project.doc;
  const active = activeVariation(project);
  const urlOf = useImageUrls(variations.map(({ thumbnail }) => thumbnail?.ref ?? null));
  const sensors = useSortSensors();

  const onDragEnd = ({ active: dragged, over }: DragEndEvent) => {
    const indexOf = (id: unknown) => variations.findIndex((variation) => variation.id === id);
    const from = indexOf(dragged.id);
    const to = indexOf(over?.id);
    const variation = variations[from];
    if (variation && to >= 0 && from !== to) move(variation, from, to);
  };

  return (
    <section className={s.strip} aria-label="Variations" data-strip>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={variations} strategy={horizontalListSortingStrategy}>
          <ol className={s.frames}>
            {variations.map((variation, index) => (
              <Frame
                key={variation.id}
                variation={variation}
                index={index}
                count={variations.length}
                active={variation.id === active.id}
                url={urlOf(variation.thumbnail?.ref ?? null)}
              />
            ))}
            <li className={s.add}>
              <FileButton
                multiple
                label="Add thumbnails as variations"
                className={s.addImages}
                onFiles={(files) => void addThumbnails(files)}
              >
                <Plus size={18} />
                <span>Add thumbnails</span>
              </FileButton>
              <button type="button" className={s.addTitle} onClick={addVariation}>
                Or start with a title
              </button>
            </li>
          </ol>
        </SortableContext>
      </DndContext>
    </section>
  );
}

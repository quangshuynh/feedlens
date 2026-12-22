import { PencilLine, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import type { Collection, ImageRef, ListedVideo, Project } from '@/core/types';
import { SAMPLE_COLLECTIONS, toListedVideos } from '@/samples';
import { addCollection, loadCollection } from '@/state/actions';
import { listKeyFor } from '@/state/feed';
import { deleteCollection, renameCollection, saveCollection, useLibrary } from '@/state/library';
import { Button, IconButton } from '@/ui/Button';
import { confirm } from '@/ui/confirm';
import { Dialog } from '@/ui/Dialog';
import { TextInput } from '@/ui/Field';
import { RenameField } from '@/ui/RenameField';
import s from './CollectionsDialog.module.css';
import { Mosaic } from './Mosaic';
import { setSession, useSession } from './session';

const close = () => setSession({ collectionsOpen: false });

interface SetProps {
  name: string;
  detail: string;
  refs: readonly (ImageRef | null)[];
  videos: () => ListedVideo[];
  /** Present for sets the creator saved. */
  collection?: Collection;
}

function VideoSet({ name, detail, refs, videos, collection }: SetProps) {
  const [renaming, setRenaming] = useState(false);
  return (
    <li className={s.set}>
      <Mosaic refs={refs} />
      <div className={s.head}>
        {renaming && collection ? (
          <RenameField
            label="Collection name"
            name={name}
            maxLength={80}
            onRename={(next) => void renameCollection(collection, next)}
            onClose={() => setRenaming(false)}
          />
        ) : (
          <h4 dir="auto">{name}</h4>
        )}
        {collection && !renaming && (
          <span className={s.manage}>
            <IconButton
              size="small"
              label={`Rename ${name}`}
              icon={<PencilLine size={15} />}
              onClick={() => setRenaming(true)}
            />
            <IconButton
              size="small"
              label={`Delete ${name}`}
              icon={<Trash2 size={15} />}
              onClick={async () => {
                const agreed = await confirm({
                  title: `Delete “${name}”?`,
                  body: 'Projects that already use these videos keep them. This cannot be undone.',
                  action: 'Delete collection',
                  danger: true,
                });
                if (agreed) await deleteCollection(collection);
              }}
            />
          </span>
        )}
      </div>
      <p className={s.detail}>{detail}</p>
      <div className={s.actions}>
        <Button
          size="small"
          aria-label={`Use this set: ${name}`}
          onClick={() => {
            loadCollection(name, videos());
            close();
          }}
        >
          Use this set
        </Button>
        <Button
          size="small"
          variant="ghost"
          aria-label={`Add to feed: ${name}`}
          onClick={() => {
            addCollection(name, videos());
            close();
          }}
        >
          Add to feed
        </Button>
      </div>
    </li>
  );
}

function SaveCurrent({ videos }: { videos: readonly ListedVideo[] }) {
  const [name, setName] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void saveCollection(name, videos);
    setName('');
    // Without a name, the button is off and cannot keep the keyboard. After a tap, the field would
    // only bring up a keyboard that nobody needs.
    if (document.activeElement?.matches(':focus-visible')) field.current?.focus();
  };
  if (videos.length === 0) return null;
  return (
    <form className={s.save} onSubmit={submit}>
      <label htmlFor="collection-name">
        Save the {videos.length === 1 ? 'video' : `${videos.length} videos`} in this feed for later
      </label>
      <TextInput
        id="collection-name"
        ref={field}
        value={name}
        maxLength={80}
        placeholder="Collection name"
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" variant="primary" disabled={!name.trim()}>
        Save collection
      </Button>
    </form>
  );
}

/** Ready-made and saved sets of competing videos. */
export function CollectionsDialog({ project }: { project: Project }) {
  const open = useSession((state) => state.collectionsOpen);
  const saved = useLibrary((state) => state.collections);
  const { videos } = project.doc[listKeyFor(project.view.surface)];
  return (
    <Dialog
      open={open}
      onClose={close}
      width="wide"
      title="Collections"
      description="Choose which videos surround yours. The samples are fictional and made for FeedLens."
      footer={<SaveCurrent videos={videos} />}
    >
      {saved.length > 0 && (
        <section className={s.group}>
          <h3>Saved by you</h3>
          <ul className={s.sets}>
            {saved.map((collection) => (
              <VideoSet
                key={collection.id}
                collection={collection}
                name={collection.name}
                detail={
                  collection.videos.length === 1 ? '1 video' : `${collection.videos.length} videos`
                }
                refs={collection.videos.map(({ thumbnail }) => thumbnail)}
                videos={() => collection.videos}
              />
            ))}
          </ul>
        </section>
      )}
      <section className={s.group}>
        <h3>Samples</h3>
        <ul className={s.sets}>
          {SAMPLE_COLLECTIONS.map((sample) => (
            <VideoSet
              key={sample.id}
              name={sample.name}
              detail={sample.summary}
              refs={sample.videos.map(({ key }) => `sample:${key}` as const)}
              videos={() => toListedVideos(sample)}
            />
          ))}
        </ul>
      </section>
    </Dialog>
  );
}

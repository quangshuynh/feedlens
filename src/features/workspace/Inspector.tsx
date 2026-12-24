import {
  ArrowLeft,
  CircleAlert,
  Contrast,
  ExternalLink,
  ImageUp,
  Info,
  Trash2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { checkThumbnail, checkTitle, formatImageType, type Check } from '@/core/checks';
import { OWN_VIDEO } from '@/core/feed';
import { formatAspectRatio, formatBytes, formatNumber, parseCount } from '@/core/format';
import { activeVariation } from '@/core/project';
import { countCharacters } from '@/core/text';
import type { ListedVideo, Project, Thumbnail, Variation } from '@/core/types';
import {
  removeListed,
  removeThumbnail,
  replaceListedPicture,
  replaceListedThumbnail,
  replaceThumbnail,
  setChannel,
  setChannelPicture,
  setStats,
  setTitle,
  updateListed,
} from '@/state/actions';
import { listKeyFor } from '@/state/feed';
import { useImageUrl } from '@/state/images';
import { toggleSection, usePreferences } from '@/state/preferences';
import { selectVideo, useStudio } from '@/state/studio';
import { Button, IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Field, ParsedField, TextArea, TextInput } from '@/ui/Field';
import { Section } from '@/ui/Section';
import { Switch } from '@/ui/Switch';
import { TitleFits } from '../title/TitleFits';
import { AvatarPicker, StatsFields } from './fields';
import { FileButton, ThumbnailWell } from './ImagePicker';
import s from './Inspector.module.css';
import { NOT_A_NUMBER } from './problems';
import { setSession } from './session';

const TITLE_LIMIT = 100;

/** Once closed, a group stays closed for every variation and video, also after the next visit. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  const closed = usePreferences(({ closedSections }) => closedSections.includes(title));
  return (
    <Section title={title} open={!closed} onToggle={() => toggleSection(title)}>
      {children}
    </Section>
  );
}

function Checks({ checks }: { checks: readonly Check[] }) {
  if (checks.length === 0) return null;
  return (
    <ul className={s.checks}>
      {checks.map(({ id, level, message }) => (
        <li key={id} className={cx(s.check, level === 'problem' && s.problem)}>
          {level === 'problem' ? <CircleAlert size={15} /> : <Info size={15} />}
          <span>{message}</span>
        </li>
      ))}
    </ul>
  );
}

function FileFacts({ thumbnail }: { thumbnail: Thumbnail }) {
  const { width, height, bytes, mime } = thumbnail;
  const facts = [
    ['Dimensions', `${width} × ${height}`],
    ['Shape', formatAspectRatio(width, height)],
    ['File size', formatBytes(bytes)],
    ['Format', formatImageType(mime)],
  ] as const;
  return (
    <dl className={s.facts}>
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function VariationDetails({ variation, project }: { variation: Variation; project: Project }) {
  const { id, thumbnail, title } = variation;
  const url = useImageUrl(thumbnail?.ref ?? null);
  const replace = (file: File) => void replaceThumbnail(id, file);
  const characters = countCharacters(title);
  return (
    <>
      <div className={cx(s.group, s.block)}>
        <ThumbnailWell
          url={url}
          hasImage={thumbnail !== null}
          label={thumbnail ? 'Replace thumbnail' : 'Choose a thumbnail'}
          onFile={replace}
        />
        {thumbnail && (
          <>
            <div className={s.row}>
              <span className={s.fileName} title={thumbnail.fileName}>
                {thumbnail.fileName}
              </span>
              <FileButton
                label="Replace thumbnail file"
                className={s.replace}
                onFiles={([file]) => {
                  if (file) replace(file);
                }}
              >
                <ImageUp size={15} />
                Replace
              </FileButton>
              <IconButton
                size="small"
                label="Measure contrast"
                icon={<Contrast size={15} />}
                onClick={() => setSession({ contrastOpen: true })}
              />
              <IconButton
                size="small"
                label="Remove thumbnail"
                icon={<Trash2 size={15} />}
                onClick={() => removeThumbnail(id)}
              />
            </div>
            <FileFacts thumbnail={thumbnail} />
            <Checks checks={checkThumbnail(thumbnail)} />
          </>
        )}
      </div>
      <div className={s.group}>
        <div className={s.block}>
          <Field
            label="Title"
            aside={
              <span className={cx(characters > TITLE_LIMIT && s.over)}>
                {characters} of {TITLE_LIMIT}
              </span>
            }
          >
            {(ids) => (
              <TextArea
                {...ids}
                rows={3}
                className={s.title}
                value={title}
                placeholder="What would make someone click?"
                // Titles are a single line on YouTube.
                onChange={(event) => setTitle(id, event.target.value.replace(/[\r\n]+/g, ' '))}
              />
            )}
          </Field>
          <Checks checks={checkTitle(title).filter(({ id: check }) => check !== 'title-empty')} />
        </div>
        <Group title="Where the title is cut off">
          <TitleFits
            title={title}
            desktopWidth={project.view.desktopWidth}
            mobileWidth={project.view.mobileWidth}
          />
        </Group>
      </div>
    </>
  );
}

function OwnVideo({ project }: { project: Project }) {
  const { channel, stats } = project.doc;
  const variation = activeVariation(project);
  return (
    <>
      <PanelHead title={`Variation ${variation.name}`} />
      <div className={s.scroll}>
        <VariationDetails variation={variation} project={project} />
        <div className={s.group}>
          <Group title="Video">
            <StatsFields value={stats} onChange={setStats} />
            <p className={s.note}>Every variation shares these details and the channel.</p>
          </Group>
          <Group title="Channel">
            <div className={s.channel}>
              <AvatarPicker
                picture={channel.avatar}
                label="Choose a channel picture"
                onFile={(file) => void setChannelPicture(file)}
              />
              <Field label="Name" className={s.grow}>
                {(ids) => (
                  <TextInput
                    {...ids}
                    value={channel.name}
                    maxLength={100}
                    onChange={(event) => setChannel({ name: event.target.value })}
                  />
                )}
              </Field>
            </div>
            {channel.avatar && (
              <Button
                size="small"
                variant="ghost"
                className={s.start}
                onClick={() => setChannel({ avatar: null })}
              >
                Remove channel picture
              </Button>
            )}
            <ParsedField
              label="Subscribers"
              problem={NOT_A_NUMBER}
              value={channel.subscribers}
              format={formatNumber}
              parse={parseCount}
              onChange={(subscribers) => setChannel({ subscribers })}
            />
            <Switch
              label="Verified channel"
              checked={channel.verified}
              onChange={(verified) => setChannel({ verified })}
            />
          </Group>
        </div>
      </div>
    </>
  );
}

function OtherVideo({ video, isUpload }: { video: ListedVideo; isUpload: boolean }) {
  const { id, title, channel, thumbnail, sourceUrl } = video;
  const url = useImageUrl(thumbnail);
  const setName = (patch: Partial<ListedVideo['channel']>) =>
    updateListed(id, { channel: { ...channel, ...patch } });
  return (
    <>
      <PanelHead
        title={isUpload ? 'Earlier upload' : 'Competing video'}
        onBack={() => selectVideo(OWN_VIDEO)}
      />
      <div className={s.scroll}>
        <div className={cx(s.group, s.block)}>
          <ThumbnailWell
            url={url}
            hasImage={thumbnail !== null}
            label={thumbnail ? 'Replace thumbnail' : 'Choose a thumbnail'}
            onFile={(file) => void replaceListedThumbnail(id, file)}
          />
          {sourceUrl && (
            <p className={s.note}>
              Imported from{' '}
              <a href={sourceUrl} target="_blank" rel="noreferrer">
                YouTube <ExternalLink size={12} />
              </a>
              . Views, length and upload date are not part of the import, so check them below.
            </p>
          )}
        </div>
        <div className={cx(s.group, s.block)}>
          <Field label="Title">
            {(ids) => (
              <TextArea
                {...ids}
                rows={3}
                className={s.title}
                value={title}
                onChange={(event) =>
                  updateListed(id, { title: event.target.value.replace(/[\r\n]+/g, ' ') })
                }
              />
            )}
          </Field>
        </div>
        <div className={s.group}>
          <Group title="Video">
            <StatsFields value={video} onChange={(patch) => updateListed(id, patch)} />
          </Group>
          {!isUpload && (
            <Group title="Channel">
              <div className={s.channel}>
                <AvatarPicker
                  picture={channel.avatar}
                  label="Choose a channel picture"
                  onFile={(file) => void replaceListedPicture(video.id, file)}
                />
                <Field label="Name" className={s.grow}>
                  {(ids) => (
                    <TextInput
                      {...ids}
                      value={channel.name}
                      maxLength={100}
                      onChange={(event) => setName({ name: event.target.value })}
                    />
                  )}
                </Field>
              </div>
              <Switch
                label="Verified channel"
                checked={channel.verified}
                onChange={(verified) => setName({ verified })}
              />
            </Group>
          )}
          <div className={s.end}>
            <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => removeListed(id)}>
              Remove from feed
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

function PanelHead({ title, onBack }: { title: ReactNode; onBack?: () => void }) {
  return (
    <header className={s.head}>
      {onBack && (
        <IconButton
          size="small"
          label="Back to your video"
          icon={<ArrowLeft size={16} />}
          onClick={onBack}
        />
      )}
      <h2>{title}</h2>
    </header>
  );
}

interface InspectorProps {
  project: Project;
  /** Something that belongs to the panel itself, such as the handle that resizes it. */
  children?: ReactNode;
}

/** Details of whatever is selected: the creator's video, or one of the videos around it. */
export function Inspector({ project, children }: InspectorProps) {
  const selectedId = useStudio((state) => state.selectedId);
  const listKey = listKeyFor(project.view.surface);
  const video = project.doc[listKey].videos.find(({ id }) => id === selectedId);
  return (
    <section className={s.panel} aria-label="Details" data-doc-fields>
      {video ? (
        <OtherVideo key={video.id} video={video} isUpload={listKey === 'uploads'} />
      ) : (
        <OwnVideo project={project} />
      )}
      {children}
    </section>
  );
}

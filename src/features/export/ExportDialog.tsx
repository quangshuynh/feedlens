import {
  Columns3,
  Copy,
  Download,
  FileJson,
  LayoutTemplate,
  Newspaper,
  Square,
} from 'lucide-react';
import { RadioGroup } from 'radix-ui';
import { useMemo, useState, type ReactNode } from 'react';
import { buildCandidates, comparedIn, comparisonNote } from '@/core/candidates';
import { DEFAULT_LAB, refsInDoc } from '@/core/project';
import { toFileName } from '@/core/text';
import type { Project } from '@/core/types';
import { isLensActive, NO_LENS } from '@/media/lens';
import { downloadBlob } from '@/state/download';
import { useImageUrls } from '@/state/images';
import { useLens } from '@/state/lens';
import { exportProject } from '@/state/library';
import { notify, notifyError } from '@/state/notices';
import { setPreferences, usePreferences } from '@/state/preferences';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { Field, TextInput } from '@/ui/Field';
import { Scaled } from '@/ui/Scaled';
import { Segmented } from '@/ui/Segmented';
import { Spinner } from '@/ui/Spinner';
import { Switch } from '@/ui/Switch';
import { useElementSize } from '@/ui/useElementSize';
import { lensFilter } from '../lens/lenses';
import { setSession, useSession } from '../workspace/session';
import { CardImage, ComparisonImage, PageImage, SheetImage } from './compositions';
import s from './ExportDialog.module.css';
import { renderImage, type ImageFormat } from './render';
import { imageSize } from './size';

type Kind = 'page' | 'card' | 'comparison' | 'sheet' | 'project';

const KINDS: readonly { kind: Kind; label: string; detail: string; icon: ReactNode }[] = [
  {
    kind: 'page',
    label: 'Feed',
    detail: 'The simulated page as an image',
    icon: <LayoutTemplate size={18} />,
  },
  {
    kind: 'card',
    label: 'Video card',
    detail: 'Only your thumbnail and title',
    icon: <Square size={18} />,
  },
  {
    kind: 'comparison',
    label: 'Side by side',
    detail: 'Your variations next to each other',
    icon: <Columns3 size={18} />,
  },
  {
    kind: 'sheet',
    label: 'Feedback sheet',
    detail: 'Made for asking a community',
    icon: <Newspaper size={18} />,
  },
  {
    kind: 'project',
    label: 'Project file',
    detail: 'A backup you can open anywhere',
    icon: <FileJson size={18} />,
  },
];

const FORMATS = [
  { value: 'image/png', label: 'PNG' },
  { value: 'image/jpeg', label: 'JPEG' },
] as const;

const SCALES = [
  { value: '1', label: '1×' },
  { value: '2', label: '2×' },
] as const;

function ProjectFileInfo({ project }: { project: Project }) {
  const { variations, competitors, uploads } = project.doc;
  const images = [...refsInDoc(project.doc)].filter((ref) => ref.startsWith('asset:')).length;
  const others = competitors.videos.length + uploads.videos.length;
  const count = (amount: number, one: string, many = `${one}s`) =>
    `${amount} ${amount === 1 ? one : many}`;
  return (
    <div className={s.info}>
      <h3>Keep a copy of important projects</h3>
      <p>
        FeedLens saves your work in this browser only. Clearing its data, or a full disk, can remove
        it without warning. A project file holds everything and opens on any computer.
      </p>
      <p>
        This one contains {count(variations.length, 'variation')}, {count(others, 'other video')}{' '}
        and {count(images, 'uploaded image')}.
      </p>
    </div>
  );
}

interface ExportProps {
  project: Project;
  /** Whether the lab is open. Only then do its settings show in the images. */
  compare: boolean;
}

function ExportForm({ project: current, compare }: ExportProps) {
  const project = compare ? current : { ...current, lab: DEFAULT_LAB };
  const [kind, setKind] = useState<Kind>(compare ? 'sheet' : 'page');
  const [format, setFormat] = useState<ImageFormat>('image/png');
  const [scale, setScale] = useState<'1' | '2'>('2');
  const [wholePage, setWholePage] = useState(false);
  const [marker, setMarker] = useState(false);
  const [question, setQuestion] = useState('Which one would you click?');
  const [smallSizes, setSmallSizes] = useState(true);
  const [useCurrentLens, setUseCurrentLens] = useState(true);
  const [busy, setBusy] = useState(false);
  const credit = usePreferences((state) => state.creditExports);
  const currentLens = useLens();
  const lens = useCurrentLens ? currentLens : NO_LENS;

  const urlOf = useImageUrls(useMemo(() => [...refsInDoc(project.doc)], [project.doc]));
  const { variations } = project.doc;
  const compareBy = comparedIn(project.lab);
  const candidates = buildCandidates(variations, compareBy, project.lab.sharedVariationId);
  const note = comparisonNote(variations, compareBy);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [image, setImage] = useState<HTMLDivElement | null>(null);
  const room = useElementSize(stage);
  const natural = useElementSize(image);

  const composition = () => {
    const shared = { project, urlOf, filter: lensFilter(lens) };
    switch (kind) {
      case 'page':
        return <PageImage {...shared} wholePage={wholePage} marker={marker} />;
      case 'card':
        return <CardImage {...shared} />;
      case 'comparison':
        return <ComparisonImage {...shared} candidates={candidates} />;
      default:
        return (
          <SheetImage
            {...shared}
            candidates={candidates}
            question={question}
            smallSizes={smallSizes}
            credit={credit}
          />
        );
    }
  };

  const render = (as: ImageFormat) => {
    const node = image?.firstElementChild;
    if (!(node instanceof HTMLElement)) return Promise.reject(new Error('Nothing to export.'));
    return renderImage(node, { scale: Number(scale), format: as, lens });
  };

  const run = async (task: () => Promise<void>, failure: string) => {
    setBusy(true);
    try {
      await task();
    } catch (error) {
      console.warn(error);
      notifyError(failure);
    } finally {
      setBusy(false);
    }
  };

  const download = () =>
    run(async () => {
      const blob = await render(format);
      const extension = format === 'image/png' ? 'png' : 'jpg';
      const place = kind === 'page' ? `-${project.view.surface}` : `-${kind}`;
      downloadBlob(blob, `${toFileName(project.name)}${place}.${extension}`);
      notify('Image saved to your downloads.');
    }, 'The image could not be made. Try 1×, or a shorter page.');

  const copy = () =>
    run(async () => {
      // Handing over the promise straight away keeps Safari from treating the copy as unasked for.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': render('image/png') })]);
      notify('Image copied. Paste it anywhere.');
    }, 'Your browser did not allow the copy. Download the image instead.');

  const padding = 48;
  const fit = Math.min(
    1,
    (room.width - padding) / (natural.width || 1),
    (room.height - padding) / (natural.height || 1),
  );
  const canCopy = 'ClipboardItem' in window && 'write' in (navigator.clipboard ?? {});
  const comparing = kind === 'comparison' || kind === 'sheet';
  const missingPair = comparing && candidates.length < 2;
  const size = imageSize(natural.width, natural.height, Number(scale));

  return (
    <div className={s.form}>
      <div className={s.options}>
        <RadioGroup.Root
          className={s.kinds}
          aria-label="What to export"
          value={kind}
          onValueChange={(value) => setKind(value as Kind)}
        >
          {KINDS.map(({ kind: value, label, detail, icon }) => (
            <RadioGroup.Item key={value} value={value} className={s.kind}>
              {icon}
              <span>
                {label}
                <span className={s.detail}>{detail}</span>
              </span>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        {kind !== 'project' && (
          <div className={s.settings}>
            {kind === 'page' && (
              <>
                <Switch
                  label="Include the whole page"
                  checked={wholePage}
                  onChange={setWholePage}
                />
                <Switch label="Mark your video" checked={marker} onChange={setMarker} />
              </>
            )}
            {kind === 'sheet' && (
              <>
                <Field label="Question">
                  {(ids) => (
                    <TextInput
                      {...ids}
                      value={question}
                      maxLength={90}
                      onChange={(event) => setQuestion(event.target.value)}
                    />
                  )}
                </Field>
                <Switch label="Show small sizes" checked={smallSizes} onChange={setSmallSizes} />
                <Switch
                  label="Mention FeedLens"
                  checked={credit}
                  onChange={(creditExports) => setPreferences({ creditExports })}
                />
              </>
            )}
            {comparing && !missingPair && note && <p className={s.note}>{note}</p>}
            {isLensActive(currentLens) && (
              <Switch
                label="Keep the current lens"
                checked={useCurrentLens}
                onChange={setUseCurrentLens}
              />
            )}
            <div className={s.pair}>
              <Segmented label="Format" value={format} options={FORMATS} onChange={setFormat} />
              <Segmented label="Size" value={scale} options={SCALES} onChange={setScale} />
            </div>
          </div>
        )}
      </div>
      <div ref={setStage} className={s.stage}>
        {kind === 'project' ? (
          <ProjectFileInfo project={project} />
        ) : missingPair ? (
          <div className={s.info}>
            <h3>{note ? 'There is nothing to compare' : 'There is only one variation'}</h3>
            <p>
              {note
                ? `${note} Compare something else, or add a different one first.`
                : 'Add another thumbnail or title first, then compare them here.'}
            </p>
          </div>
        ) : (
          room.width > 0 && (
            <div className={s.preview} style={{ opacity: natural.width ? 1 : 0 }}>
              <Scaled width={natural.width || 1600} scale={fit}>
                <div ref={setImage} className={s.image} data-export-image inert>
                  {composition()}
                </div>
              </Scaled>
            </div>
          )
        )}
      </div>
      <footer className={s.foot}>
        {kind !== 'project' && !missingPair && natural.width > 0 && (
          <p>
            {size.width} × {size.height} pixels
            {size.reduced && ', the most this browser can draw'}
          </p>
        )}
        {busy && <Spinner label="Drawing the image" />}
        {kind === 'project' ? (
          <Button
            variant="primary"
            icon={<Download size={16} />}
            onClick={() => void exportProject(project)}
          >
            Download project file
          </Button>
        ) : (
          <>
            {canCopy && (
              <Button
                icon={<Copy size={16} />}
                disabled={busy || missingPair}
                onClick={() => void copy()}
              >
                Copy image
              </Button>
            )}
            <Button
              variant="primary"
              icon={<Download size={16} />}
              disabled={busy || missingPair}
              onClick={() => void download()}
            >
              Download {format === 'image/png' ? 'PNG' : 'JPEG'}
            </Button>
          </>
        )}
      </footer>
    </div>
  );
}

export function ExportDialog({ project, compare }: ExportProps) {
  const open = useSession((state) => state.exportOpen);
  return (
    <Dialog
      open={open}
      onClose={() => setSession({ exportOpen: false })}
      title="Export"
      width="wide"
      flush
    >
      <ExportForm project={project} compare={compare} />
    </Dialog>
  );
}

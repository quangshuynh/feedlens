import { useEffect, useRef, useState, type FormEvent } from 'react';
import { importVideos, type FailedImport } from '@/state/actions';
import { notify } from '@/state/notices';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { Field, TextArea } from '@/ui/Field';
import { Spinner } from '@/ui/Spinner';
import s from './ImportDialog.module.css';
import { setSession, useSession } from './session';

const MAX_LINKS = 20;

const close = () => setSession({ importLinks: null });

function ImportForm({ initial }: { initial: string }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<FailedImport[]>([]);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const links = text.split(/\s+/).filter(Boolean).slice(0, MAX_LINKS);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    setFailed([]);
    const problems = await importVideos(links, controller.signal);
    if (controller.signal.aborted) return;
    setBusy(false);
    const added = links.length - problems.length;
    if (added > 0) {
      notify(`Imported ${added === 1 ? 'the video' : `${added} videos`}. Check the view counts.`);
    }
    if (problems.length === 0) {
      close();
      return;
    }
    // Only the links that still need attention stay behind.
    setText(problems.map(({ link }) => link).join('\n'));
    setFailed(problems);
  };

  return (
    <form className={s.form} onSubmit={(event) => void submit(event)}>
      <Field
        label="Video links"
        hint="One per line, up to 20. FeedLens asks YouTube for each title, channel name and thumbnail. View counts, lengths and dates are not available this way, so you fill those in."
      >
        {(ids) => (
          <TextArea
            {...ids}
            rows={4}
            value={text}
            spellCheck={false}
            placeholder="https://www.youtube.com/watch?v=…"
            disabled={busy}
            onChange={(event) => setText(event.target.value)}
          />
        )}
      </Field>
      {failed.length > 0 && (
        <ul className={s.failed} role="alert">
          {failed.map(({ link, message }) => (
            <li key={link}>
              <strong>{link}</strong>
              {message}
            </li>
          ))}
        </ul>
      )}
      <div className={s.actions}>
        {busy && <Spinner label="Asking YouTube" />}
        <Button variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={busy || links.length === 0}>
          {links.length > 1 ? `Import ${links.length} videos` : 'Import video'}
        </Button>
      </div>
    </form>
  );
}

export function ImportDialog() {
  const initial = useSession((state) => state.importLinks);
  return (
    <Dialog
      open={initial !== null}
      onClose={close}
      title="Import from YouTube"
      description="Place real, public videos next to yours."
    >
      {initial !== null && <ImportForm initial={initial} />}
    </Dialog>
  );
}

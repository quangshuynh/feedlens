import { useEffect, useState } from 'react';
import { formatBytes } from '@/core/format';
import { useLibrary } from '@/state/library';
import { notify } from '@/state/notices';
import { askToKeepStorage, describeStorage, type StorageDetails } from '@/storage/capacity';
import { Button } from '@/ui/Button';
import { askToClearEverything } from './clear';
import s from './StoragePanel.module.css';

/** Says where projects live and how to keep them, before someone finds out the hard way. */
export function StoragePanel() {
  const projects = useLibrary((state) => state.projects);
  const [details, setDetails] = useState<StorageDetails | null>(null);

  useEffect(() => {
    let current = true;
    void describeStorage().then((next) => {
      if (current) setDetails(next);
    });
    return () => {
      current = false;
    };
  }, [projects]);

  const keep = async () => {
    const kept = await askToKeepStorage();
    setDetails((old) => old && { ...old, kept });
    notify(
      kept
        ? 'Your browser will not clear your projects by itself.'
        : 'Your browser did not agree to keep them. Export the projects that matter to you.',
    );
  };

  return (
    <section className={s.panel}>
      <div>
        <h2>Your projects live in this browser</h2>
        <p>
          They are not uploaded anywhere, so nobody can restore them for you. Deleting site data
          removes them, and a browser that runs out of space can do the same. Export the projects
          you want to keep.
        </p>
        <p className={s.facts}>
          {details?.usedBytes != null && `This site uses about ${formatBytes(details.usedBytes)}. `}
          {details?.kept && 'Your browser has agreed not to clear it by itself.'}
        </p>
      </div>
      <div className={s.actions}>
        {details?.kept === false && (
          <Button onClick={() => void keep()}>Ask the browser to keep them</Button>
        )}
        <Button variant="ghost" onClick={() => void askToClearEverything()}>
          Delete everything
        </Button>
      </div>
    </section>
  );
}

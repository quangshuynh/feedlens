import { setPreferences, usePreferences } from '@/state/preferences';
import { Dialog } from '@/ui/Dialog';
import { Kbd } from '@/ui/Kbd';
import { Switch } from '@/ui/Switch';
import { setSession, useSession } from './session';
import { SHORTCUT_GROUPS } from './shortcuts';
import s from './ShortcutsDialog.module.css';

export function ShortcutsDialog() {
  const open = useSession((state) => state.shortcutsOpen);
  const enabled = usePreferences((state) => state.shortcuts);
  return (
    <Dialog
      open={open}
      onClose={() => setSession({ shortcutsOpen: false })}
      title="Keyboard shortcuts"
    >
      <div className={s.groups}>
        {SHORTCUT_GROUPS.map(({ title, shortcuts }) => (
          <section key={title}>
            <h3>{title}</h3>
            <dl>
              {shortcuts.map(({ keys, label }) => (
                <div key={keys} className={s.row}>
                  <dt>{label}</dt>
                  <dd>
                    <Kbd keys={keys} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <div className={s.setting}>
        <Switch
          label="Single-key shortcuts"
          hint="Turn these off if they get in the way of a screen reader or voice control. Shortcuts with Ctrl or Command keep working."
          checked={enabled}
          onChange={(shortcuts) => setPreferences({ shortcuts })}
        />
      </div>
    </Dialog>
  );
}

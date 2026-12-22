import { CircleAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dismissNotice, useNotices, type Notice } from '@/state/notices';
import { Button, IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Spinner } from '@/ui/Spinner';
import s from './Notices.module.css';

const SHOWN_FOR = 6_000;
const SHOWN_WITH_ACTION_FOR = 10_000;

function NoticeCard({ notice }: { notice: Notice }) {
  const { id, tone, message, action } = notice;
  const [held, setHeld] = useState(false);

  useEffect(() => {
    // Problems stay until someone has read them, and work until it is done. The rest waits while
    // it is being looked at.
    if (held || tone !== 'info') return;
    const timer = setTimeout(() => dismissNotice(id), action ? SHOWN_WITH_ACTION_FOR : SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [held, id, tone, action]);

  return (
    <li
      className={cx(s.notice, tone === 'error' && s.error, tone === 'busy' && s.busy)}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {tone === 'error' && <CircleAlert size={16} />}
      {tone === 'busy' && <Spinner />}
      <p role={tone === 'error' ? 'alert' : undefined}>{message}</p>
      {action && (
        <Button
          size="small"
          variant="ghost"
          onClick={() => {
            action.run();
            dismissNotice(id);
          }}
        >
          {action.label}
        </Button>
      )}
      {tone !== 'busy' && (
        <IconButton
          size="small"
          label="Dismiss"
          side="top"
          icon={<X size={15} />}
          onClick={() => dismissNotice(id)}
        />
      )}
    </li>
  );
}

/** Short messages about what just happened, plus a silent line for screen readers. */
export function Notices() {
  const notices = useNotices((state) => state.notices);
  const announcement = useNotices((state) => state.announcement);
  return (
    <>
      {/* Spelled out, because an open dialog hides everything except explicit live regions. */}
      <ul className={s.notices} aria-live="polite" data-notices>
        {notices.map((notice) => (
          <NoticeCard key={notice.id} notice={notice} />
        ))}
      </ul>
      <p className={s.announcement} role="status" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}

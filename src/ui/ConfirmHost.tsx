import { AlertDialog } from 'radix-ui';
import { Button } from './Button';
import { settleConfirm, usePending } from './confirm';
import { cx } from './cx';
import s from './Dialog.module.css';
import { useReturnFocus } from './useReturnFocus';

/** Shows the question asked with `confirm`. Rendered once, near the root. */
export function ConfirmHost() {
  const pending = usePending((state) => state.pending);
  const { remember, restore } = useReturnFocus();
  return (
    <AlertDialog.Root
      open={pending !== null}
      onOpenChange={(open) => !open && settleConfirm(false)}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={s.scrim} />
        <AlertDialog.Content
          className={cx(s.content, s.narrow)}
          onOpenAutoFocus={remember}
          onCloseAutoFocus={restore}
        >
          <header className={s.header}>
            <div>
              <AlertDialog.Title className={s.title}>{pending?.title}</AlertDialog.Title>
              <AlertDialog.Description className={s.description}>
                {pending?.body}
              </AlertDialog.Description>
            </div>
          </header>
          <footer className={s.footer}>
            <AlertDialog.Cancel asChild>
              <Button variant="ghost">Cancel</Button>
            </AlertDialog.Cancel>
            <Button
              variant={pending?.danger ? 'danger' : 'primary'}
              onClick={() => settleConfirm(true)}
            >
              {pending?.action}
            </Button>
          </footer>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

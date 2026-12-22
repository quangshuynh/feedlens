import { X } from 'lucide-react';
import { Dialog as Radix } from 'radix-ui';
import type { ReactNode } from 'react';
import { IconButton } from './Button';
import { cx } from './cx';
import s from './Dialog.module.css';
import { useReturnFocus } from './useReturnFocus';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: 'narrow' | 'medium' | 'wide';
  /** Lets the content reach the edges and manage its own spacing. */
  flush?: boolean;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 'medium',
  flush = false,
}: DialogProps) {
  const { remember, restore } = useReturnFocus();
  return (
    <Radix.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className={s.scrim} />
        <Radix.Content
          className={cx(s.content, s[width])}
          data-dialog
          // Starts on the dialog itself, unless a field inside asked for focus. The first control is
          // the close button, which nobody opens a dialog for.
          onOpenAutoFocus={(event) => {
            remember();
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={restore}
          // Notices float above dialogs. Using one is not a reason to close what is underneath.
          onInteractOutside={(event) => {
            if ((event.target as Element).closest('[data-notices]')) event.preventDefault();
          }}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <header className={s.header}>
            <div>
              <Radix.Title className={s.title}>{title}</Radix.Title>
              {description && (
                <Radix.Description className={s.description}>{description}</Radix.Description>
              )}
            </div>
            <Radix.Close asChild>
              <IconButton label="Close" tooltip={false} icon={<X size={18} />} />
            </Radix.Close>
          </header>
          <div className={cx(s.body, flush && s.flush)}>{children}</div>
          {footer && <footer className={s.footer}>{footer}</footer>}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

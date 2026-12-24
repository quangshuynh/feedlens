import { X } from 'lucide-react';
import { Dialog as Radix } from 'radix-ui';
import type { ReactNode } from 'react';
import { IconButton } from './Button';
import { cx } from './cx';
import s from './Dialog.module.css';
import { useModal } from './useModal';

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
  const modal = useModal();
  return (
    <Radix.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className={s.scrim} />
        <Radix.Content
          className={cx(s.content, s[width])}
          data-dialog
          {...modal}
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

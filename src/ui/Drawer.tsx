import { Dialog as Radix } from 'radix-ui';
import type { ReactNode } from 'react';
import s from './Drawer.module.css';
import { useModal } from './useModal';

interface DrawerProps {
  label: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A panel that slides over the page when there is no room to keep it open beside it. */
export function Drawer({ label, open, onClose, children }: DrawerProps) {
  const modal = useModal();
  return (
    <Radix.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className={s.scrim} />
        <Radix.Content className={s.drawer} data-drawer aria-describedby={undefined} {...modal}>
          <Radix.Title className={s.title}>{label}</Radix.Title>
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

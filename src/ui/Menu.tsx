import { Check } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { createContext, use, useRef, type ReactElement, type ReactNode } from 'react';
import { cx } from './cx';
import { Kbd } from './Kbd';
import s from './Menu.module.css';

interface MenuProps {
  trigger: ReactElement;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'right' | 'bottom' | 'left';
}

/** Runs an action once the menu is gone. */
const AfterClosing = createContext<(action: () => void) => void>((action) => action());

export function Menu({ trigger, children, align = 'start', side = 'bottom' }: MenuProps) {
  const waiting = useRef<(() => void) | null>(null);
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={s.content}
          align={align}
          side={side}
          sideOffset={4}
          collisionPadding={8}
          onCloseAutoFocus={(event) => {
            const action = waiting.current;
            waiting.current = null;
            if (!action) return;
            // Otherwise the button of the menu takes the focus from what the action brings up.
            event.preventDefault();
            action();
          }}
        >
          <AfterClosing value={(action) => (waiting.current = action)}>{children}</AfterClosing>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

interface MenuItemProps {
  icon?: ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  /** For an entry that brings up a field to type in, which would lose the focus otherwise. */
  takesFocus?: boolean;
  onSelect: () => void;
  children: ReactNode;
}

export function MenuItem({
  icon,
  shortcut,
  danger,
  disabled,
  takesFocus,
  onSelect,
  children,
}: MenuItemProps) {
  const afterClosing = use(AfterClosing);
  return (
    <DropdownMenu.Item
      className={cx(s.item, danger && s.danger)}
      disabled={disabled}
      onSelect={() => (takesFocus ? afterClosing(onSelect) : onSelect())}
    >
      <span className={s.icon}>{icon}</span>
      <span className={s.label}>{children}</span>
      {shortcut && <Kbd keys={shortcut} />}
    </DropdownMenu.Item>
  );
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className={s.separator} />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <DropdownMenu.Label className={s.heading}>{children}</DropdownMenu.Label>;
}

export interface MenuChoice<T extends string> {
  value: T;
  label: string;
  detail?: string;
  icon?: ReactNode;
  shortcut?: string;
}

interface MenuChoicesProps<T extends string> {
  value: T;
  choices: readonly MenuChoice<T>[];
  onChange: (value: T) => void;
}

export function MenuChoices<T extends string>({ value, choices, onChange }: MenuChoicesProps<T>) {
  return (
    <DropdownMenu.RadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
      {choices.map((choice) => (
        <DropdownMenu.RadioItem key={choice.value} value={choice.value} className={s.item}>
          <span className={s.icon}>{choice.icon}</span>
          <span className={s.label}>
            {choice.label}
            {choice.detail && <span className={s.detail}>{choice.detail}</span>}
          </span>
          {choice.shortcut && <Kbd keys={choice.shortcut} />}
          <span className={s.check}>
            <DropdownMenu.ItemIndicator>
              <Check size={16} />
            </DropdownMenu.ItemIndicator>
          </span>
        </DropdownMenu.RadioItem>
      ))}
    </DropdownMenu.RadioGroup>
  );
}

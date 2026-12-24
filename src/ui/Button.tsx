import type { ComponentProps, ReactNode } from 'react';
import s from './Button.module.css';
import { cx } from './cx';
import { Tooltip } from './Tooltip';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'small' | 'medium' | 'large';

interface Look {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

const look = (variant: Variant, size: Size, className?: string) =>
  cx(s.button, s[variant], s[size], className);

export function Button({
  variant = 'secondary',
  size = 'medium',
  icon,
  className,
  children,
  ...props
}: Look & ComponentProps<'button'>) {
  return (
    <button type="button" className={look(variant, size, className)} {...props}>
      {icon}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'secondary',
  size = 'medium',
  icon,
  className,
  children,
  ...props
}: Look & ComponentProps<'a'>) {
  return (
    <a className={look(variant, size, className)} {...props}>
      {icon}
      {children}
    </a>
  );
}

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'aria-label' | 'children'> {
  /** Names the button for assistive technology and in its tooltip. */
  label: string;
  icon: ReactNode;
  shortcut?: string;
  size?: Size;
  /** Set for buttons that switch something on and off. */
  pressed?: boolean;
  /** Turn off where the icon is obvious, so Escape is never spent on closing the tooltip. */
  tooltip?: boolean;
  side?: 'top' | 'right' | 'bottom' | 'left';
}

export function IconButton({
  label,
  icon,
  shortcut,
  size = 'medium',
  pressed,
  tooltip = true,
  side,
  className,
  ...props
}: IconButtonProps) {
  const button = (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      className={cx(s.button, s.ghost, s.icon, s[size], className)}
      {...props}
    >
      {icon}
    </button>
  );
  if (!tooltip) return button;
  return (
    <Tooltip label={label} shortcut={shortcut} side={side}>
      {button}
    </Tooltip>
  );
}

import s from './Kbd.module.css';

const isApple = /mac|iphone|ipad/i.test(navigator.userAgent);

const NAMES: Record<string, string> = {
  mod: isApple ? '⌘' : 'Ctrl',
  shift: isApple ? '⇧' : 'Shift',
  alt: isApple ? '⌥' : 'Alt',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  escape: 'Esc',
};

/** Shows a key combination, using the names on the person's own keyboard. */
export function Kbd({ keys }: { keys: string }) {
  return (
    <span className={s.keys}>
      {keys.split('+').map((key) => (
        <kbd key={key} className={s.key}>
          {NAMES[key] ?? key.toUpperCase()}
        </kbd>
      ))}
    </span>
  );
}

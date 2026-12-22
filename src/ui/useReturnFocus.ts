import { useMemo, useRef } from 'react';

const LAYERS = '[role="dialog"], [role="alertdialog"], [role="menu"]';

/** The last control used on the page, and the menu or popover that was opened from it since. */
const last: { control: HTMLElement | null; opened: Element | null } = {
  control: null,
  opened: null,
};

document.addEventListener('focusin', ({ target }) => {
  if (!(target instanceof HTMLElement)) return;
  const layer = target.closest(LAYERS);
  if (!layer) {
    last.control = target;
    last.opened = null;
    return;
  }
  // A mouse click does not focus the button of a menu, so the menu has to say who opened it.
  const opener = layer.id && document.querySelector(`[aria-controls="${CSS.escape(layer.id)}"]`);
  if (opener instanceof HTMLElement) {
    last.control = opener;
    last.opened = layer;
  }
});

function currentControl(): HTMLElement | null {
  const active = document.activeElement === document.body ? null : document.activeElement;
  // Choosing an entry removes the menu, which leaves its button as the place to go back to.
  if (last.opened && (!active || last.opened.contains(active))) return last.control;
  return active instanceof HTMLElement ? active : null;
}

/**
 * Gives the keyboard back to where it was when a dialog closes. Dialogs open from shortcuts,
 * menus and pasted links, so there is no single button that Radix could return to by itself.
 */
export function useReturnFocus() {
  const origin = useRef<HTMLElement | null>(null);
  return useMemo(
    () => ({
      remember: () => {
        origin.current = currentControl();
      },
      restore: (event: Event) => {
        event.preventDefault();
        if (origin.current?.isConnected) origin.current.focus();
      },
    }),
    [],
  );
}

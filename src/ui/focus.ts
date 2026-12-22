import { useMemo, useRef } from 'react';

const LAYERS = '[role="dialog"], [role="alertdialog"], [role="menu"]';
const NOTICES = '[data-notices]';
const CONTROLS = 'a[href], button, input, select, textarea, [tabindex="0"]';

/** Fields that people type in. A field for files is only a button. */
export const TYPING = 'input:not([type="file"]), textarea, select, [contenteditable="true"]';

/** Where a control was before it went away. */
interface Gap {
  parent: Node;
  before: Node | null;
  /** What was taken out: the control itself, or something around it. */
  lost: Node;
}

interface Spot {
  control: HTMLElement;
  gap?: Gap;
}

/** The control used last on the page itself. */
let onPage: Spot | null = null;
/** The one used last in front of the page: in a menu, a dialog or a notice. */
let inFront: Spot | null = null;
/** The menu or popover that `onPage` has opened. */
let opened: Element | null = null;

function noteFocus({ target }: FocusEvent): void {
  if (!(target instanceof HTMLElement)) return;
  const layer = target.closest(LAYERS);
  if (!layer && !target.closest(NOTICES)) {
    onPage = { control: target };
    inFront = null;
    opened = null;
    return;
  }
  // A dialog takes the focus itself when a control in it goes away. That is no new place.
  if (target !== layer) inFront = { control: target };
  // A mouse click does not focus the button of a menu, so the menu has to say who opened it.
  const opener = layer?.id && document.querySelector(`[aria-controls="${CSS.escape(layer.id)}"]`);
  if (opener instanceof HTMLElement) {
    onPage = { control: opener };
    opened = layer;
  }
}

function noteRemovals(records: readonly MutationRecord[]): void {
  let lost = false;
  for (const spot of [onPage, inFront]) {
    if (!spot || (spot.gap?.parent ?? spot.control).isConnected) continue;
    for (const { target, removedNodes, previousSibling } of records) {
      for (const node of removedNodes) {
        if (node.contains(spot.gap?.parent ?? spot.control)) {
          spot.gap = { parent: target, before: previousSibling, lost: spot.gap?.lost ?? node };
        }
      }
    }
    lost = true;
  }
  // Menus and dialogs give the focus back themselves, a moment after they close.
  if (lost) setTimeout(recoverFocus);
}

function take(element: Element | null | undefined): boolean {
  if (!(element instanceof HTMLElement)) return false;
  element.focus({ preventScroll: true });
  if (document.activeElement !== element) return false;
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  return true;
}

/** The control in a neighbor that matches the lost one, such as the same button in the next row. */
function counterpart(neighbor: Element, { control, gap }: Spot): Element | null {
  let match: Element | undefined = neighbor;
  const steps: number[] = [];
  for (let node: Element = control; node !== gap?.lost && node.parentElement;) {
    steps.unshift([...node.parentElement.children].indexOf(node));
    node = node.parentElement;
  }
  for (const step of steps) match = match?.children[step];
  return match?.tagName === control.tagName ? match : null;
}

function takeFirst(neighbor: Element): boolean {
  if (neighbor.matches('main')) return take(neighbor);
  return [neighbor, ...neighbor.querySelectorAll(CONTROLS)].some(
    // Focusing a text field would bring up the keyboard of a phone.
    (element) => element.matches(CONTROLS) && !element.matches(TYPING) && take(element),
  );
}

/** Elements by their distance from a gap. Those after it, or in its place, come first. */
function around(next: Node | null, previous: Node | null): Element[] {
  const found: Element[] = [];
  while (next || previous) {
    for (const node of [next, previous]) if (node instanceof Element) found.push(node);
    next = next?.nextSibling ?? null;
    previous = previous?.previousSibling ?? null;
  }
  return found;
}

function fill(spot: Spot, { parent, before, lost }: Gap): void {
  if (lost instanceof Element && lost.matches('main') && take(document.querySelector('main'))) {
    return;
  }
  let next = before?.parentNode === parent ? before.nextSibling : parent.firstChild;
  let previous = next ? next.previousSibling : parent.lastChild;
  for (let place: Node | null = parent; place && place !== document.body;) {
    const neighbors = around(next, previous);
    if (neighbors.some((element) => take(counterpart(element, spot)))) return;
    if (neighbors.some(takeFirst)) return;
    next = place.nextSibling;
    previous = place.previousSibling;
    place = place.parentNode;
  }
}

/** Does nothing while something has the focus. */
function recoverFocus(): void {
  const active = document.activeElement ?? document.body;
  const dialog = active.matches(LAYERS) ? active : null;
  if (active !== document.body && !dialog) return;
  const spot = dialog ? inFront : onPage;
  if (!spot) return;
  if (spot.control.isConnected) {
    if (!dialog) spot.control.focus();
  } else if (spot.gap && (!dialog || dialog.contains(spot.gap.parent))) {
    fill(spot, spot.gap);
  }
}

/**
 * Keeps the keyboard in place. When the control that has the focus goes away, such as the button
 * in a row that was just deleted, browsers start again at the top of the page. This moves on to
 * the nearest control instead.
 */
export function startKeepingFocus(): () => void {
  document.addEventListener('focusin', noteFocus);
  const observer = new MutationObserver(noteRemovals);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    document.removeEventListener('focusin', noteFocus);
    observer.disconnect();
    onPage = inFront = opened = null;
  };
}

function currentControl(): HTMLElement | null {
  const active = document.activeElement === document.body ? null : document.activeElement;
  // Choosing an entry removes the menu, which leaves its button as the place to go back to.
  if (opened && (!active || opened.contains(active))) return onPage?.control ?? null;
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
        else recoverFocus();
      },
    }),
    [],
  );
}

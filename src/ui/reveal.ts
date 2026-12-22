const MARGIN = 24;

const beyond = (start: number, end: number, first: number, last: number) =>
  start < first ? start - first : Math.max(0, end - last);

/**
 * Scrolls a list just far enough to show one of its items. The browser's own `scrollIntoView`
 * would also move everything around the list.
 */
export function revealInList(item: HTMLElement | null): void {
  const list = item?.parentElement;
  if (!item || !list) return;
  const inner = item.getBoundingClientRect();
  const outer = list.getBoundingClientRect();
  list.scrollLeft += beyond(inner.left - MARGIN, inner.right + MARGIN, outer.left, outer.right);
  list.scrollTop += beyond(inner.top - MARGIN, inner.bottom + MARGIN, outer.top, outer.bottom);
}

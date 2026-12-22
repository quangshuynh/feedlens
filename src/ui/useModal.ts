import { useReturnFocus } from './focus';

/** How every dialog treats the keyboard and what lies around it, whatever it looks like. */
export function useModal() {
  const { remember, restore } = useReturnFocus();
  return {
    // Starts on the dialog itself, unless a field inside asked for focus. The first control is
    // often the close button, which nobody opens a dialog for.
    onOpenAutoFocus: (event: Event) => {
      remember();
      event.preventDefault();
      (event.currentTarget as HTMLElement).focus();
    },
    onCloseAutoFocus: restore,
    // Escape gives up a new name first, and closes the dialog the next time.
    onEscapeKeyDown: (event: KeyboardEvent) => {
      if ((event.target as Element).closest('[data-uses-escape]')) event.preventDefault();
    },
    // Notices float above dialogs. Using one is not a reason to close what is underneath.
    onInteractOutside: (event: Event) => {
      if ((event.target as Element).closest('[data-notices]')) event.preventDefault();
    },
  };
}

import { useEffect } from 'react';
import { navigate } from '@/app/router';
import type { Project } from '@/core/types';
import { shuffleOwnSlot, showVariation, stepVariation } from '@/state/actions';
import { setLens, useLens } from '@/state/lens';
import { usePreferences } from '@/state/preferences';
import { redoEdit, setView, undoEdit } from '@/state/studio';
import { TYPING } from '@/ui/focus';
import { setSession } from './session';
import { SURFACES } from './surfaces';

export interface Shortcut {
  keys: string;
  label: string;
}

/** Shown in the shortcuts dialog. `useShortcuts` below makes them work. */
export const SHORTCUT_GROUPS: readonly { title: string; shortcuts: readonly Shortcut[] }[] = [
  {
    title: 'Preview',
    shortcuts: [
      { keys: 'shift+1', label: 'Home' },
      { keys: 'shift+2', label: 'Search results' },
      { keys: 'shift+3', label: 'Suggested videos' },
      { keys: 'shift+4', label: 'Channel videos' },
      { keys: 'shift+5', label: 'Subscriptions' },
      { keys: 'd', label: 'Switch between desktop and phone' },
      { keys: 't', label: 'Switch the YouTube theme' },
      { keys: 'r', label: 'Try another position for your video' },
      { keys: 'm', label: 'Mark your video' },
      { keys: 'g', label: 'Look at it in grayscale' },
    ],
  },
  {
    title: 'Variations',
    shortcuts: [
      { keys: '1', label: 'Show the first variation, up to 9' },
      { keys: '[', label: 'Previous variation' },
      { keys: ']', label: 'Next variation' },
      { keys: 'c', label: 'Switch between preview and compare' },
    ],
  },
  {
    title: 'Editing',
    shortcuts: [
      { keys: 'mod+z', label: 'Undo' },
      { keys: 'mod+shift+z', label: 'Redo' },
      { keys: 'mod+v', label: 'Paste a thumbnail or a YouTube link' },
      { keys: 'mod+e', label: 'Export' },
      { keys: 'alt+up', label: 'Move the focused video up' },
      { keys: 'alt+down', label: 'Move the focused video down' },
      { keys: '?', label: 'Show this list' },
    ],
  },
];

// The drawer holds a part of the workspace, so the shortcuts work in it as well.
const LAYERS = '[role="dialog"]:not([data-drawer]), [role="alertdialog"], [role="menu"]';

function runWithModifier(event: KeyboardEvent): boolean {
  switch (event.key.toLowerCase()) {
    case 'z':
      if (event.shiftKey) redoEdit();
      else undoEdit();
      return true;
    case 'y':
      redoEdit();
      return true;
    case 'e':
      setSession({ exportOpen: true });
      return true;
    default:
      return false;
  }
}

function runSingleKey(event: KeyboardEvent, project: Project, compare: boolean): boolean {
  const digit = /^Digit([1-9])$/.exec(event.code)?.[1];
  if (digit) {
    const index = Number(digit) - 1;
    if (event.shiftKey) {
      const surface = SURFACES[index]?.value;
      if (surface) setView({ surface });
      return Boolean(surface);
    }
    const variation = project.doc.variations[index];
    if (variation) showVariation(variation.id);
    return Boolean(variation);
  }
  const { device, youtubeTheme, showMarker } = project.view;
  switch (event.key.toLowerCase()) {
    case '[':
      stepVariation(-1);
      return true;
    case ']':
      stepVariation(1);
      return true;
    case 'd':
      setView({ device: device === 'desktop' ? 'mobile' : 'desktop' });
      return true;
    case 't':
      setView({ youtubeTheme: youtubeTheme === 'light' ? 'dark' : 'light' });
      return true;
    case 'm':
      setView({ showMarker: !showMarker });
      return true;
    case 'r':
      shuffleOwnSlot();
      return true;
    case 'g':
      setLens({ mode: useLens.getState().mode === 'grayscale' ? 'none' : 'grayscale' });
      return true;
    case 'c':
      navigate({ page: 'studio', projectId: project.id, compare: !compare });
      return true;
    case '?':
      setSession({ shortcutsOpen: true });
      return true;
    default:
      return false;
  }
}

export function useShortcuts(project: Project | null, compare: boolean): void {
  const singleKeys = usePreferences((state) => state.shortcuts);
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : document.body;
      if (event.defaultPrevented || event.isComposing || target.closest(LAYERS)) return;
      const field = target.closest(TYPING);
      // Fields that belong to the project share its undo history. Other fields keep their own.
      if (field && !field.closest('[data-doc-fields]')) return;
      let handled = false;
      if (event.ctrlKey || event.metaKey) {
        if (!event.altKey) handled = runWithModifier(event);
      } else if (!field && singleKeys && !event.altKey) {
        handled = runSingleKey(event, project, compare);
      }
      if (handled) event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, compare, singleKeys]);
}

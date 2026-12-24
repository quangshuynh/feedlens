import { create } from 'zustand';
import type { BlindTest } from '../compare/blind';

export type MobileTab = 'edit' | 'preview' | 'feed';
export type Zoom = 'fit' | number;

export const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5] as const;

interface Session {
  /** The feed drawer on medium screens. */
  drawerOpen: boolean;
  tab: MobileTab;
  zoom: Zoom;
  exportOpen: boolean;
  shortcutsOpen: boolean;
  collectionsOpen: boolean;
  contrastOpen: boolean;
  /** Links waiting in the import dialog. Null while it is closed. */
  importLinks: string | null;
  /** Kept here, so that a look at the preview does not end it. */
  blindTest: { projectId: string; test: BlindTest } | null;
}

/** What is open right now. Resets with the page, unlike preferences. */
export const useSession = create<Session>(() => ({
  drawerOpen: false,
  tab: 'preview',
  zoom: 'fit',
  exportOpen: false,
  shortcutsOpen: false,
  collectionsOpen: false,
  contrastOpen: false,
  importLinks: null,
  blindTest: null,
}));

export const setSession = (patch: Partial<Session>) => useSession.setState(patch);

/** Closes every dialog and drawer. They belong to the page they were opened on. */
export const closeLayers = () =>
  setSession({
    drawerOpen: false,
    exportOpen: false,
    shortcutsOpen: false,
    collectionsOpen: false,
    contrastOpen: false,
    importLinks: null,
  });

import { create } from 'zustand';
import { NO_LENS, type LensSettings } from '@/media/lens';

/**
 * The inspection lens covers the preview and the comparison lab. It is a way of looking, so it
 * is not saved: reopening a project never shows thumbnails through a forgotten filter.
 */
export const useLens = create<LensSettings>(() => NO_LENS);

export const setLens = (patch: Partial<LensSettings>) => useLens.setState(patch);
export const clearLens = () => useLens.setState(NO_LENS);

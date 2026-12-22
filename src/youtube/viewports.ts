import type { Device } from '@/core/types';

export interface ViewportPreset {
  width: number;
  height: number;
  name: string;
}

export const VIEWPORT_PRESETS: Record<Device, readonly ViewportPreset[]> = {
  desktop: [
    { width: 1024, height: 768, name: 'Small window' },
    { width: 1280, height: 720, name: 'Compact laptop' },
    { width: 1366, height: 768, name: 'Common laptop' },
    { width: 1440, height: 900, name: 'Laptop' },
    { width: 1920, height: 1080, name: 'Full HD monitor' },
    { width: 2560, height: 1440, name: 'Large monitor' },
  ],
  mobile: [
    { width: 360, height: 800, name: 'Small Android' },
    { width: 375, height: 667, name: 'Small iPhone' },
    { width: 390, height: 844, name: 'iPhone' },
    { width: 412, height: 915, name: 'Large Android' },
    { width: 430, height: 932, name: 'Large iPhone' },
  ],
};

/** The height that goes with a width: from the presets, or in proportion for custom widths. */
export function viewportHeight(device: Device, width: number): number {
  const preset = VIEWPORT_PRESETS[device].find((item) => item.width === width);
  if (preset) return preset.height;
  return Math.round(width * (device === 'desktop' ? 0.6 : 2.16));
}

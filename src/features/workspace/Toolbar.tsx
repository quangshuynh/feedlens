import {
  Aperture,
  ChevronDown,
  Dices,
  Monitor,
  Moon,
  ScanEye,
  Smartphone,
  Sun,
  X,
  ZoomIn,
} from 'lucide-react';
import type { Device, Project, YouTubeTheme } from '@/core/types';
import { isLensActive } from '@/media/lens';
import { shuffleOwnSlot } from '@/state/actions';
import { clearLens, useLens } from '@/state/lens';
import { setView } from '@/state/studio';
import { Button, IconButton } from '@/ui/Button';
import { Field, ParsedInput } from '@/ui/Field';
import { Menu, MenuChoices } from '@/ui/Menu';
import { Popover } from '@/ui/Popover';
import { ScrollRow } from '@/ui/ScrollRow';
import { Segmented } from '@/ui/Segmented';
import { DESKTOP_WIDTH, MOBILE_WIDTH } from '@/youtube/layout';
import { VIEWPORT_PRESETS } from '@/youtube/viewports';
import { LensControls } from '../lens/LensControls';
import { LENSES } from '../lens/lenses';
import { setSession, useSession, ZOOM_STEPS } from './session';
import { SURFACES, surfaceOf } from './surfaces';
import s from './Toolbar.module.css';
import { useLayoutSize } from './useLayoutSize';

export function SurfaceMenu({ project }: { project: Project }) {
  const current = surfaceOf(project.view.surface);
  return (
    <Menu
      trigger={
        <Button variant="ghost" icon={current.icon} className={s.surface}>
          {current.label}
          <ChevronDown size={14} />
        </Button>
      }
    >
      <MenuChoices
        value={project.view.surface}
        choices={SURFACES}
        onChange={(surface) => setView({ surface })}
      />
    </Menu>
  );
}

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: <Monitor size={16} /> },
  { value: 'mobile', label: 'Phone', icon: <Smartphone size={16} /> },
] as const;

export function DeviceSwitch({ project }: { project: Project }) {
  return (
    <Segmented<Device>
      compact
      label="Device"
      shortcut="d"
      value={project.view.device}
      options={DEVICES}
      onChange={(device) => setView({ device })}
    />
  );
}

export function WidthControl({ project }: { project: Project }) {
  const { device, desktopWidth, mobileWidth } = project.view;
  const width = device === 'desktop' ? desktopWidth : mobileWidth;
  const range = device === 'desktop' ? DESKTOP_WIDTH : MOBILE_WIDTH;
  const setWidth = (next: number) =>
    setView(device === 'desktop' ? { desktopWidth: next } : { mobileWidth: next });
  const presets = VIEWPORT_PRESETS[device];
  return (
    <Popover
      label="Window width"
      align="start"
      trigger={
        <Button variant="ghost" className={s.width} aria-label={`Window width, ${width} px`}>
          {width} px
          <ChevronDown size={14} />
        </Button>
      }
    >
      <ul className={s.presets}>
        {presets.map((preset) => (
          <li key={preset.width}>
            <button
              type="button"
              className={s.preset}
              aria-pressed={preset.width === width}
              onClick={() => setWidth(preset.width)}
            >
              {preset.name}
              <span>
                {preset.width} × {preset.height}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Field
        label="Custom width"
        hint={`${range.min} to ${range.max} pixels. YouTube rearranges itself as this changes.`}
      >
        {(ids) => (
          <ParsedInput
            {...ids}
            inputMode="numeric"
            value={width}
            format={String}
            parse={(text) => {
              const value = Number(text.trim());
              return Number.isInteger(value) && value >= range.min && value <= range.max
                ? value
                : null;
            }}
            onChange={setWidth}
          />
        )}
      </Field>
    </Popover>
  );
}

const PAGE_THEMES = [
  { value: 'light', label: 'Light YouTube theme', icon: <Sun size={16} /> },
  { value: 'dark', label: 'Dark YouTube theme', icon: <Moon size={16} /> },
] as const;

export function PageThemeSwitch({ project }: { project: Project }) {
  return (
    <Segmented<YouTubeTheme>
      compact
      label="YouTube theme"
      shortcut="t"
      value={project.view.youtubeTheme}
      options={PAGE_THEMES}
      onChange={(youtubeTheme) => setView({ youtubeTheme })}
    />
  );
}

export function LensMenu() {
  const lens = useLens();
  const active = isLensActive(lens);
  const label =
    lens.mode === 'none'
      ? `Blur ${lens.blur} px`
      : (LENSES.find(({ mode }) => mode === lens.mode)?.label ?? 'Lens');
  return (
    <span className={s.lens}>
      <Popover
        label="Lens"
        // Opens away from the page, because its effect is what people want to look at.
        align="start"
        trigger={
          <Button
            variant={active ? 'secondary' : 'ghost'}
            icon={<Aperture size={16} />}
            aria-label={active ? `Lens: ${label}` : 'Lens'}
          >
            <span className={s.optional}>{active ? label : 'Lens'}</span>
          </Button>
        }
      >
        <LensControls />
      </Popover>
      {active && <IconButton label="Remove lens" icon={<X size={16} />} onClick={clearLens} />}
    </span>
  );
}

function ZoomMenu() {
  const zoom = useSession((state) => state.zoom);
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  return (
    <Menu
      align="end"
      trigger={
        <Button
          variant="ghost"
          icon={<ZoomIn size={16} />}
          aria-label={`Zoom, ${zoom === 'fit' ? 'fit to window' : percent(zoom)}`}
        >
          <span className={s.optional}>{zoom === 'fit' ? 'Fit' : percent(zoom)}</span>
        </Button>
      }
    >
      <MenuChoices
        value={String(zoom)}
        choices={[
          { value: 'fit', label: 'Fit to window' },
          ...ZOOM_STEPS.map((value) => ({
            value: String(value),
            label: value === 1 ? '100%, actual size' : percent(value),
          })),
        ]}
        onChange={(value) => setSession({ zoom: value === 'fit' ? 'fit' : Number(value) })}
      />
    </Menu>
  );
}

export function Toolbar({ project }: { project: Project }) {
  const narrow = useLayoutSize() === 'narrow';
  const { showMarker } = project.view;
  const shuffle = (
    <IconButton
      label="Try another position"
      shortcut="r"
      icon={<Dices size={17} />}
      onClick={shuffleOwnSlot}
    />
  );
  const marker = (
    <IconButton
      label="Mark your video"
      shortcut="m"
      icon={<ScanEye size={17} />}
      pressed={showMarker}
      onClick={() => setView({ showMarker: !showMarker })}
    />
  );
  return (
    <div className={s.toolbar} role="group" aria-label="Preview settings">
      <ScrollRow className={s.row}>
        <SurfaceMenu project={project} />
        {narrow ? (
          // The row scrolls on a phone, so what people need most comes first. Pages always fit there.
          <>
            <DeviceSwitch project={project} />
            <PageThemeSwitch project={project} />
            <LensMenu />
            {marker}
            {shuffle}
            <WidthControl project={project} />
          </>
        ) : (
          <>
            <span className={s.divider} />
            <DeviceSwitch project={project} />
            <WidthControl project={project} />
            <PageThemeSwitch project={project} />
            <span className={s.spacer} />
            {shuffle}
            {marker}
            <LensMenu />
            <ZoomMenu />
          </>
        )}
      </ScrollRow>
    </div>
  );
}

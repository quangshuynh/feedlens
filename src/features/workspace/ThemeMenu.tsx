import { Monitor, Moon, Sun } from 'lucide-react';
import { setPreferences, usePreferences, type ThemeChoice } from '@/state/preferences';
import { IconButton } from '@/ui/Button';
import { Menu, MenuChoices, type MenuChoice } from '@/ui/Menu';

const THEMES: readonly MenuChoice<ThemeChoice>[] = [
  { value: 'system', label: 'Match system', icon: <Monitor size={16} /> },
  { value: 'light', label: 'Light', icon: <Sun size={16} /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={16} /> },
];

/** The look of FeedLens itself. The simulated page has its own switch. */
export function ThemeMenu({ side = 'right' }: { side?: 'right' | 'bottom' }) {
  const theme = usePreferences((state) => state.theme);
  const current = THEMES.find(({ value }) => value === theme);
  return (
    <Menu
      side={side}
      align="end"
      trigger={<IconButton label="FeedLens theme" icon={current?.icon} side={side} />}
    >
      <MenuChoices
        value={theme}
        choices={THEMES}
        onChange={(next) => setPreferences({ theme: next })}
      />
    </Menu>
  );
}

import { CirclePlay, House, ListVideo, Search, SquareUser } from 'lucide-react';
import type { Surface } from '@/core/types';
import type { MenuChoice } from '@/ui/Menu';

export const SURFACES: readonly MenuChoice<Surface>[] = [
  {
    value: 'home',
    label: 'Home',
    detail: 'The first page viewers see',
    icon: <House size={16} />,
    shortcut: 'shift+1',
  },
  {
    value: 'search',
    label: 'Search results',
    detail: 'Next to videos on the same topic',
    icon: <Search size={16} />,
    shortcut: 'shift+2',
  },
  {
    value: 'suggested',
    label: 'Suggested videos',
    detail: 'Beside or below a playing video',
    icon: <CirclePlay size={16} />,
    shortcut: 'shift+3',
  },
  {
    value: 'channel',
    label: 'Channel videos',
    detail: 'With your earlier uploads',
    icon: <SquareUser size={16} />,
    shortcut: 'shift+4',
  },
  {
    value: 'subscriptions',
    label: 'Subscriptions',
    detail: 'The newest videos from channels people follow',
    icon: <ListVideo size={16} />,
    shortcut: 'shift+5',
  },
];

export const surfaceOf = (surface: Surface): MenuChoice<Surface> =>
  SURFACES.find(({ value }) => value === surface) as MenuChoice<Surface>;

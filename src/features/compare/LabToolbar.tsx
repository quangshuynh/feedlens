import { ChevronDown, EyeOff, ImageOff, Shuffle } from 'lucide-react';
import type { Ref } from 'react';
import type { CompareBy, LabView, Project } from '@/core/types';
import { setLab } from '@/state/studio';
import { Button, IconButton } from '@/ui/Button';
import { Menu, MenuChoices, MenuLabel, MenuSeparator, type MenuChoice } from '@/ui/Menu';
import { ScrollRow } from '@/ui/ScrollRow';
import { Segmented, type SegmentedOption } from '@/ui/Segmented';
import {
  DeviceSwitch,
  LensMenu,
  PageThemeSwitch,
  SurfaceMenu,
  WidthControl,
} from '../workspace/Toolbar';
import { useLayoutSize } from '../workspace/useLayoutSize';
import s from './LabToolbar.module.css';

const VIEWS: readonly SegmentedOption<LabView>[] = [
  { value: 'cards', label: 'Cards' },
  { value: 'feed', label: 'In feed' },
  { value: 'flip', label: 'Flip' },
  { value: 'sizes', label: 'Sizes' },
  { value: 'titles', label: 'Titles' },
];

const COMPARISONS: readonly MenuChoice<CompareBy>[] = [
  { value: 'variations', label: 'Variations', detail: 'Each thumbnail with its own title' },
  { value: 'thumbnails', label: 'Thumbnails', detail: 'All with the same title' },
  { value: 'titles', label: 'Titles', detail: 'All with the same thumbnail' },
  { value: 'combinations', label: 'Every combination', detail: 'Each thumbnail with each title' },
];

function CompareMenu({ project }: { project: Project }) {
  const { compareBy, sharedVariationId } = project.lab;
  const { variations } = project.doc;
  const shared = variations.find(({ id }) => id === sharedVariationId) ?? variations[0];
  const sharesOne = compareBy === 'thumbnails' || compareBy === 'titles';
  const current = COMPARISONS.find(({ value }) => value === compareBy);
  return (
    <Menu
      trigger={
        <Button variant="ghost" className={s.compare}>
          {current?.label}
          {sharesOne && shared && (
            <span className={s.shared}>
              with {compareBy === 'thumbnails' ? 'title' : 'thumbnail'} {shared.name}
            </span>
          )}
          <ChevronDown size={14} />
        </Button>
      }
    >
      <MenuChoices
        value={compareBy}
        choices={COMPARISONS}
        onChange={(value) => setLab({ compareBy: value })}
      />
      {sharesOne && variations.length > 1 && (
        <>
          <MenuSeparator />
          <MenuLabel>
            {compareBy === 'thumbnails' ? 'Use the title from' : 'Use the thumbnail from'}
          </MenuLabel>
          <MenuChoices
            value={shared?.id ?? ''}
            choices={variations.map(({ id, name }) => ({ value: id, label: `Variation ${name}` }))}
            onChange={(id) => setLab({ sharedVariationId: id })}
          />
        </>
      )}
    </Menu>
  );
}

interface LabToolbarProps {
  project: Project;
  blind: boolean;
  canTest: boolean;
  testButton: Ref<HTMLButtonElement>;
  onBlindTest: () => void;
}

export function LabToolbar({ project, blind, canTest, testButton, onBlindTest }: LabToolbarProps) {
  const { view, showThumbnails, showTitles } = project.lab;
  const showsPage = view !== 'titles' && view !== 'sizes';
  const narrow = useLayoutSize() === 'narrow';
  const groups = (
    <>
      <div className={s.group}>
        <Segmented
          label="View"
          value={view}
          options={blind ? VIEWS.slice(0, 2) : VIEWS}
          onChange={(next) => setLab({ view: next })}
        />
        {view !== 'titles' && !blind && <CompareMenu project={project} />}
      </div>
      <div className={s.group}>
        {showsPage && <SurfaceMenu project={project} />}
        {showsPage && <DeviceSwitch project={project} />}
        {showsPage && <WidthControl project={project} />}
        {view !== 'titles' && <PageThemeSwitch project={project} />}
      </div>
      <div className={s.group}>
        {showsPage && (
          <>
            <IconButton
              label={showThumbnails ? 'Hide thumbnails to judge titles' : 'Show thumbnails'}
              icon={<ImageOff size={17} />}
              pressed={!showThumbnails}
              onClick={() => setLab({ showThumbnails: !showThumbnails, showTitles: true })}
            />
            <IconButton
              label={showTitles ? 'Hide titles to judge thumbnails' : 'Show titles'}
              icon={<EyeOff size={17} />}
              pressed={!showTitles}
              onClick={() => setLab({ showTitles: !showTitles, showThumbnails: true })}
            />
          </>
        )}
        {view !== 'titles' && <LensMenu />}
        <Button
          ref={testButton}
          variant={blind ? 'secondary' : 'ghost'}
          icon={<Shuffle size={16} />}
          disabled={!canTest}
          aria-pressed={blind}
          onClick={onBlindTest}
        >
          Blind test
        </Button>
      </div>
    </>
  );
  return (
    <div className={s.toolbar} role="group" aria-label="Comparison settings">
      {narrow ? <ScrollRow className={s.row}>{groups}</ScrollRow> : groups}
    </div>
  );
}

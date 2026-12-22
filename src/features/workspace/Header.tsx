import {
  CircleAlert,
  Download,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Redo2,
  RefreshCw,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { hrefTo } from '@/app/router';
import { Logomark } from '@/brand/Logo';
import type { Project } from '@/core/types';
import { useLibrary } from '@/state/library';
import { setPreferences, usePreferences } from '@/state/preferences';
import { redoEdit, renameOpenProject, undoEdit, useStudio } from '@/state/studio';
import { Button, IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Tooltip } from '@/ui/Tooltip';
import s from './Header.module.css';
import { setSession, useSession } from './session';
import { useLayoutSize } from './useLayoutSize';

function ProjectName({ project }: { project: Project }) {
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <Tooltip label="Rename project">
        <button type="button" className={s.name} onClick={() => setDraft(project.name)}>
          <h1>{project.name}</h1>
        </button>
      </Tooltip>
    );
  }
  const finish = () => {
    renameOpenProject(draft);
    setDraft(null);
  };
  return (
    <input
      className={s.rename}
      aria-label="Project name"
      value={draft}
      maxLength={120}
      size={Math.max(12, draft.length)}
      // Focus follows the click that turned the name into a field.
      ref={(input) => input?.focus()}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={finish}
      onKeyDown={(event) => {
        if (event.key === 'Enter') finish();
        if (event.key === 'Escape') setDraft(null);
      }}
    />
  );
}

function SaveStatus() {
  const save = useStudio((state) => state.save);
  const persistent = useLibrary((state) => state.persistent);
  if (save === 'failed' || !persistent) {
    return (
      <Tooltip
        label={
          persistent
            ? 'Your browser could not store this project. Export it to keep it.'
            : 'FeedLens cannot use this browser’s storage, so work is lost when the page closes. Export it to keep it.'
        }
      >
        <button
          type="button"
          className={cx(s.save, s.unsaved)}
          onClick={() => setSession({ exportOpen: true })}
        >
          <CircleAlert size={14} />
          Not saved
        </button>
      </Tooltip>
    );
  }
  return (
    <span className={s.save}>
      {save === 'pending' && <RefreshCw size={12} />}
      {save === 'pending' ? 'Saving' : 'Saved'}
    </span>
  );
}

function ModeSwitch({ projectId, compare }: { projectId: string; compare: boolean }) {
  const link = (label: string, value: boolean) => (
    <a
      className={cx(s.mode, compare === value && s.current)}
      href={hrefTo({ page: 'studio', projectId, compare: value })}
      aria-current={compare === value ? 'page' : undefined}
    >
      {label}
    </a>
  );
  return (
    <nav className={s.modes} aria-label="Mode">
      {link('Preview', false)}
      {link('Compare', true)}
    </nav>
  );
}

export function Header({ project, compare }: { project: Project; compare: boolean }) {
  const history = useStudio((state) => state.history);
  const { feedOpen, inspectorOpen } = usePreferences();
  const drawerOpen = useSession((state) => state.drawerOpen);
  const size = useLayoutSize();
  const lastEdit = history.past.at(-1)?.label;
  const nextEdit = history.future.at(-1)?.label;
  const lower = (label?: string) => label && label.charAt(0).toLowerCase() + label.slice(1);

  return (
    <header className={s.header}>
      {size === 'narrow' && (
        <a className={s.home} href={hrefTo({ page: 'projects' })} aria-label="All projects">
          <Logomark size={22} />
        </a>
      )}
      {size !== 'narrow' && !compare && (
        <IconButton
          label={(size === 'wide' ? feedOpen : drawerOpen) ? 'Hide feed list' : 'Show feed list'}
          icon={<PanelLeft size={18} />}
          pressed={size === 'wide' ? feedOpen : drawerOpen}
          onClick={() =>
            size === 'wide'
              ? setPreferences({ feedOpen: !feedOpen })
              : setSession({ drawerOpen: !drawerOpen })
          }
        />
      )}
      <div className={s.title}>
        <ProjectName key={project.id} project={project} />
        <SaveStatus />
      </div>
      {size !== 'narrow' && <ModeSwitch projectId={project.id} compare={compare} />}
      <div className={s.actions}>
        <IconButton
          label={lastEdit ? `Undo ${lower(lastEdit)}` : 'Undo'}
          shortcut="mod+z"
          icon={<Undo2 size={18} />}
          disabled={!lastEdit}
          onClick={undoEdit}
        />
        <IconButton
          label={nextEdit ? `Redo ${lower(nextEdit)}` : 'Redo'}
          shortcut="mod+shift+z"
          icon={<Redo2 size={18} />}
          disabled={!nextEdit}
          onClick={redoEdit}
        />
        <Button
          variant="primary"
          className={s.export}
          icon={size === 'narrow' ? <Download size={16} /> : undefined}
          aria-label="Export"
          onClick={() => setSession({ exportOpen: true })}
        >
          {size !== 'narrow' && 'Export'}
        </Button>
        {size !== 'narrow' && !compare && (
          <IconButton
            label={inspectorOpen ? 'Hide details' : 'Show details'}
            icon={size === 'tall' ? <PanelBottom size={18} /> : <PanelRight size={18} />}
            pressed={inspectorOpen}
            onClick={() => setPreferences({ inspectorOpen: !inspectorOpen })}
          />
        )}
      </div>
    </header>
  );
}

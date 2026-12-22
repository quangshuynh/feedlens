import {
  Copy,
  Download,
  Ellipsis,
  FileInput,
  PencilLine,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { hrefTo, navigate } from '@/app/router';
import { Logomark } from '@/brand/Logo';
import { formatSince } from '@/core/format';
import { PROJECT_FILE_EXTENSION } from '@/core/projectFile';
import { coverOf } from '@/core/project';
import type { Project } from '@/core/types';
import { SAMPLE_PROJECT_ID } from '@/samples';
import { useImageUrl } from '@/state/images';
import {
  copyProject,
  deleteProject,
  exportProject,
  importProject,
  refreshLibrary,
  renameProject,
  resetSampleProject,
  useLibrary,
} from '@/state/library';
import { useStudio } from '@/state/studio';
import { Brackets } from '@/ui/Brackets';
import { Button, IconButton } from '@/ui/Button';
import { confirm } from '@/ui/confirm';
import { cx } from '@/ui/cx';
import { TextInput } from '@/ui/Field';
import { Menu, MenuItem, MenuSeparator } from '@/ui/Menu';
import { Spinner } from '@/ui/Spinner';
import { SiteFooter } from '../site/SiteFrame';
import { openSample, startCreating } from '../site/start';
import { FileButton } from '../workspace/ImagePicker';
import { Rail } from '../workspace/Rail';
import { ThemeMenu } from '../workspace/ThemeMenu';
import { useLayoutSize } from '../workspace/useLayoutSize';
import s from './ProjectsPage.module.css';
import { StoragePanel } from './StoragePanel';

async function askToDelete(project: Project) {
  const agreed = await confirm({
    title: `Delete “${project.name}”?`,
    body: 'The project and the images only it uses are removed from this browser. This cannot be undone.',
    action: 'Delete project',
    danger: true,
  });
  if (agreed) await deleteProject(project.id);
}

async function askToReset() {
  const agreed = await confirm({
    title: 'Restore the original sample?',
    body: 'Your changes to the sample project are lost. Duplicate it first to keep them.',
    action: 'Restore sample',
    danger: true,
  });
  if (agreed) await resetSampleProject();
}

function ProjectMenu({ project, onRename }: { project: Project; onRename: () => void }) {
  return (
    <Menu
      align="end"
      trigger={
        <IconButton
          className={s.more}
          label={`Options for ${project.name}`}
          icon={<Ellipsis size={18} />}
        />
      }
    >
      <MenuItem icon={<PencilLine size={16} />} onSelect={onRename}>
        Rename
      </MenuItem>
      <MenuItem icon={<Copy size={16} />} onSelect={() => void copyProject(project)}>
        Duplicate
      </MenuItem>
      <MenuItem icon={<Download size={16} />} onSelect={() => void exportProject(project)}>
        Export project file
      </MenuItem>
      {project.id === SAMPLE_PROJECT_ID && (
        <MenuItem icon={<RotateCcw size={16} />} onSelect={() => void askToReset()}>
          Restore original sample
        </MenuItem>
      )}
      <MenuSeparator />
      <MenuItem danger icon={<Trash2 size={16} />} onSelect={() => void askToDelete(project)}>
        Delete
      </MenuItem>
    </Menu>
  );
}

function ProjectTile({ project, open }: { project: Project; open: boolean }) {
  const [renaming, setRenaming] = useState(false);
  const url = useImageUrl(coverOf(project)?.ref ?? null);
  const { length } = project.doc.variations;
  return (
    <li className={s.tile}>
      <a
        className={s.cover}
        href={hrefTo({ page: 'studio', projectId: project.id, compare: false })}
        aria-label={`Open ${project.name}`}
      >
        {url ? <img src={url} alt="" /> : <span className={s.blank}>No thumbnail yet</span>}
        {open && <Brackets gap={6} arm={14} />}
      </a>
      <div className={s.caption}>
        <div className={s.words}>
          {renaming ? (
            <TextInput
              aria-label="Project name"
              className={s.rename}
              defaultValue={project.name}
              maxLength={120}
              ref={(input) => input?.focus()}
              onFocus={(event) => event.target.select()}
              onBlur={(event) => {
                void renameProject(project, event.target.value);
                setRenaming(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
                if (event.key === 'Escape') setRenaming(false);
              }}
            />
          ) : (
            <h2>{project.name}</h2>
          )}
          <p>
            {length === 1 ? '1 variation' : `${length} variations`}, edited{' '}
            {formatSince(project.updatedAt)}
          </p>
        </div>
        <ProjectMenu project={project} onRename={() => setRenaming(true)} />
      </div>
    </li>
  );
}

async function importFrom([file]: File[]) {
  const projectId = file && (await importProject(file));
  if (projectId) navigate({ page: 'studio', projectId, compare: false });
}

function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={s.notice}>
      <p>{children}</p>
      {action}
    </div>
  );
}

function Warnings() {
  const persistent = useLibrary((state) => state.persistent);
  const damagedIds = useLibrary((state) => state.damagedIds);
  const removeDamaged = async () => {
    for (const id of damagedIds) await deleteProject(id);
  };
  return (
    <>
      {!persistent && (
        <Notice>
          FeedLens cannot use this browser’s storage, which is common in private windows. Projects
          are lost when you close this page, so export what you want to keep. Reload the page to try
          again.
        </Notice>
      )}
      {damagedIds.length > 0 && (
        <Notice action={<Button onClick={() => void removeDamaged()}>Remove</Button>}>
          {damagedIds.length === 1
            ? 'One project is damaged and cannot be opened.'
            : `${damagedIds.length} projects are damaged and cannot be opened.`}{' '}
          If you exported it before, you can import that file again.
        </Notice>
      )}
    </>
  );
}

function NoProjects() {
  return (
    <div className={s.empty}>
      <h2>No projects yet</h2>
      <p>Drop a thumbnail anywhere to start with it, or look around in the sample project first.</p>
      <div>
        <Button variant="primary" onClick={() => void startCreating()}>
          New project
        </Button>
        <Button onClick={() => void openSample()}>Open the sample project</Button>
      </div>
    </div>
  );
}

/** Reads the list when the page opens, and again when someone comes back from another tab. */
function useFreshLibrary() {
  useEffect(() => {
    void refreshLibrary();
    const onReturn = () => {
      if (document.visibilityState === 'visible') void refreshLibrary();
    };
    document.addEventListener('visibilitychange', onReturn);
    return () => document.removeEventListener('visibilitychange', onReturn);
  }, []);
}

export function ProjectsPage() {
  const projects = useLibrary((state) => state.projects);
  const openId = useStudio((state) => state.project?.id);
  const narrow = useLayoutSize() === 'narrow';
  useFreshLibrary();
  const hasSample = projects?.some(({ id }) => id === SAMPLE_PROJECT_ID);

  return (
    <div className={cx(s.page, narrow && s.narrow)}>
      {!narrow && <Rail />}
      <header className={s.header}>
        {narrow && (
          <a className={s.home} href={hrefTo({ page: 'home' })} aria-label="FeedLens home">
            <Logomark size={22} />
          </a>
        )}
        <h1>Projects</h1>
        {!narrow && projects && projects.length > 0 && !hasSample && (
          <Button variant="ghost" onClick={() => void openSample()}>
            Open the sample project
          </Button>
        )}
        <FileButton
          accept={`${PROJECT_FILE_EXTENSION},.json,application/json`}
          label="Import a project file"
          className={s.import}
          onFiles={(files) => void importFrom(files)}
        >
          <FileInput size={16} />
          {!narrow && 'Import'}
        </FileButton>
        {narrow && <ThemeMenu side="bottom" />}
        <Button
          variant="primary"
          icon={<Plus size={16} />}
          aria-label="New project"
          onClick={() => void startCreating()}
        >
          {!narrow && 'New project'}
        </Button>
      </header>
      <div className={s.body}>
        <main className={s.main}>
          <Warnings />
          {projects === null ? (
            <div className={s.empty}>
              <Spinner label="Loading projects" size={20} />
            </div>
          ) : projects.length === 0 ? (
            <NoProjects />
          ) : (
            <ul className={s.tiles}>
              {projects.map((project) => (
                <ProjectTile key={project.id} project={project} open={project.id === openId} />
              ))}
            </ul>
          )}
          <StoragePanel />
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}

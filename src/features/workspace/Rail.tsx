import { BookOpen, FolderOpen, Keyboard, Plus } from 'lucide-react';
import { hrefTo, navigate, useRoute } from '@/app/router';
import { Logomark } from '@/brand/Logo';
import { coverOf } from '@/core/project';
import type { Project } from '@/core/types';
import { useImageUrls } from '@/state/images';
import { startNewProject, useLibrary } from '@/state/library';
import { useStudio } from '@/state/studio';
import { Brackets } from '@/ui/Brackets';
import { IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Tooltip } from '@/ui/Tooltip';
import s from './Rail.module.css';
import { setSession } from './session';
import { ThemeMenu } from './ThemeMenu';

const RECENT = 7;

/** The open project is always fresher than its stored copy. */
function useRecentProjects(): Project[] {
  const stored = useLibrary((state) => state.projects);
  const open = useStudio((state) => state.project);
  const projects = (stored ?? []).map((project) => (project.id === open?.id ? open : project));
  if (open && !projects.some(({ id }) => id === open.id)) projects.unshift(open);
  const recent = projects.slice(0, RECENT);
  // The open project keeps its place in the list, even when it is an old one.
  if (open && !recent.includes(open)) recent.splice(-1, 1, open);
  return recent;
}

/** Compact project navigation: every recent project is its own thumbnail. */
export function Rail() {
  const route = useRoute();
  const projects = useRecentProjects();
  const urlOf = useImageUrls(projects.map((project) => coverOf(project)?.ref ?? null));
  const openId = route.page === 'studio' ? route.projectId : null;
  const compare = route.page === 'studio' && route.compare;

  const create = async () => {
    const id = await startNewProject();
    if (id) navigate({ page: 'studio', projectId: id, compare: false });
  };

  return (
    <nav className={s.rail} aria-label="Projects">
      <Tooltip label="FeedLens home" side="right">
        <a className={s.logo} href={hrefTo({ page: 'home' })} aria-label="FeedLens home">
          <Logomark size={26} />
        </a>
      </Tooltip>
      <ul className={s.projects}>
        {projects.map((project) => {
          const current = project.id === openId;
          const url = urlOf(coverOf(project)?.ref ?? null);
          return (
            <li key={project.id}>
              <Tooltip label={project.name} side="right">
                <a
                  className={cx(s.project, current && s.current)}
                  href={hrefTo({ page: 'studio', projectId: project.id, compare })}
                  aria-label={project.name}
                  aria-current={current ? 'page' : undefined}
                >
                  {url && <img src={url} alt="" />}
                  {current && <Brackets gap={4} arm={7} weight={1.5} />}
                </a>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      <IconButton
        label="New project"
        side="right"
        icon={<Plus size={18} />}
        onClick={() => void create()}
      />
      <Tooltip label="All projects" side="right">
        <a
          className={cx(s.link, route.page === 'projects' && s.active)}
          href={hrefTo({ page: 'projects' })}
          aria-label="All projects"
          aria-current={route.page === 'projects' ? 'page' : undefined}
        >
          <FolderOpen size={18} />
        </a>
      </Tooltip>
      <span className={s.spacer} />
      <Tooltip label="Guide" side="right">
        <a className={s.link} href={hrefTo({ page: 'guide' })} aria-label="Guide">
          <BookOpen size={18} />
        </a>
      </Tooltip>
      <IconButton
        label="Keyboard shortcuts"
        shortcut="?"
        side="right"
        icon={<Keyboard size={18} />}
        onClick={() => setSession({ shortcutsOpen: true })}
      />
      <ThemeMenu />
    </nav>
  );
}

import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createProject } from '@/core/project';
import { setSession } from '@/features/workspace/session';
import { useNotices } from '@/state/notices';
import { closeProject } from '@/state/studio';
import { setRepository } from '@/storage';
import { MemoryRepository } from '@/storage/memoryRepository';
import { stubObjectUrls } from '@/test/images';
import { confirm } from '@/ui/confirm';
import { App } from './App';
import { navigate } from './router';

let repository: MemoryRepository;

beforeEach(() => {
  stubObjectUrls();
  window.scrollTo = () => undefined;
  window.location.hash = '';
  closeProject();
  repository = new MemoryRepository();
  setRepository(repository);
});

const heading = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name });

describe('the bare address', () => {
  it('introduces FeedLens on a first visit', async () => {
    render(<App />);
    expect(await heading('See how your next video stands out')).toBeInTheDocument();
    expect(document.title).toBe('FeedLens: YouTube thumbnail and title preview');
  });

  it('brings people back to the project they had open', async () => {
    const project = createProject({ name: 'Lens video' });
    await repository.saveProject(project);
    await repository.setLastProjectId(project.id);
    render(<App />);
    expect(await heading('Lens video')).toBeInTheDocument();
    expect(window.location.hash).toBe(`#/studio/${project.id}`);
    expect(document.title).toBe('Lens video - FeedLens');
  });

  it('introduces FeedLens when that project is gone', async () => {
    await repository.setLastProjectId('deleted-elsewhere');
    render(<App />);
    expect(await heading('See how your next video stands out')).toBeInTheDocument();
  });
});

describe('pages', () => {
  it.each([
    ['guide', 'Getting started', 'Getting started - FeedLens'],
    ['about', 'About FeedLens', 'About - FeedLens'],
    ['privacy', 'Privacy', 'Privacy - FeedLens'],
    ['projects', 'Projects', 'Projects - FeedLens'],
    ['nothing-here', 'There is no page at this address', 'Page not found - FeedLens'],
  ])('shows %s with its own title', async (page, name, title) => {
    window.location.hash = `#/${page}`;
    render(<App />);
    expect(await heading(name)).toBeInTheDocument();
    expect(document.title).toBe(title);
  });

  it('explains when a project is not in this browser', async () => {
    window.location.hash = '#/studio/from-a-friend';
    render(<App />);
    expect(await heading('This project is not in this browser')).toBeInTheDocument();
  });

  it('show what other tabs did to the projects, once someone is back', async () => {
    await repository.saveProject(createProject({ name: 'Old' }));
    window.location.hash = '#/projects';
    render(<App />);
    expect(await screen.findByRole('link', { name: 'Open Old' })).toBeInTheDocument();
    await repository.saveProject(createProject({ name: 'New' }));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(await screen.findByRole('link', { name: 'Open New' })).toBeInTheDocument();
  });

  it('moves focus and announces the title after a change of page', async () => {
    window.location.hash = '#/guide';
    render(<App />);
    await heading('Getting started');
    act(() => navigate({ page: 'about' }));
    await heading('About FeedLens');
    await waitFor(() => expect(document.activeElement).toContainElement(screen.getByRole('main')));
    expect(await screen.findByText('About - FeedLens')).toBeInTheDocument();
  });
});

describe('announcements', () => {
  const studio = (projectId: string) => ({ page: 'studio', projectId, compare: false }) as const;

  /** Everything a screen reader gets to hear from now on. */
  function listen(): string[] {
    const heard: string[] = [];
    useNotices.subscribe(({ announcement }, before) => {
      if (announcement !== before.announcement) heard.push(announcement);
    });
    return heard;
  }

  it('name the project that opens, not the one before', async () => {
    const [first, second] = ['First', 'Second'].map((name) => createProject({ name }));
    await repository.saveProject(first!);
    await repository.saveProject(second!);
    window.location.hash = `#/studio/${first!.id}`;
    render(<App />);
    await heading('First');
    const heard = listen();
    act(() => navigate(studio(second!.id)));
    await heading('Second');
    expect(document.title).toBe('Second - FeedLens');
    expect(heard).toEqual(['Second - FeedLens']);
  });

  it('say when a project is missing, but not about the next one', async () => {
    const project = createProject({ name: 'Lens video' });
    await repository.saveProject(project);
    window.location.hash = '#/guide';
    render(<App />);
    await heading('Getting started');
    const heard = listen();
    act(() => navigate(studio('from-a-friend')));
    await heading('This project is not in this browser');
    act(() => navigate({ page: 'projects' }));
    await heading('Projects');
    act(() => navigate(studio(project.id)));
    await heading('Lens video');
    expect(heard).toEqual([
      'This project is not in this browser',
      'Projects - FeedLens',
      'Lens video - FeedLens',
    ]);
  });
});

describe('leaving a page', () => {
  /** Changing the address in jsdom takes effect a moment later. */
  const visit = async (page: 'guide' | 'about') => {
    const arrived = new Promise((resolve) => {
      window.addEventListener('hashchange', resolve, { once: true });
    });
    await act(async () => {
      navigate({ page });
      await arrived;
    });
  };

  it('closes its dialogs', async () => {
    await visit('guide');
    render(<App />);
    act(() => setSession({ shortcutsOpen: true }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await visit('about');
    expect(await heading('About FeedLens')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('answers an open question with no', async () => {
    await visit('guide');
    render(<App />);
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = confirm({ title: 'Really?', body: 'Gone for good.', action: 'Delete' });
    });
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    await visit('about');
    await expect(answer).resolves.toBe(false);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createProject } from '@/core/project';
import { setSession } from '@/features/workspace/session';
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

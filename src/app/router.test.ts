import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { hrefTo, navigate, parseRoute, useRoute, type Route } from './router';

beforeEach(() => {
  window.location.hash = '';
});

describe('parseRoute', () => {
  it.each<[string, Route]>([
    ['', { page: 'start' }],
    ['#', { page: 'start' }],
    ['#/', { page: 'start' }],
    ['#/home', { page: 'home' }],
    ['#/projects', { page: 'projects' }],
    ['#/guide', { page: 'guide' }],
    ['#/about', { page: 'about' }],
    ['#/privacy', { page: 'privacy' }],
    ['#/studio/abc', { page: 'studio', projectId: 'abc', compare: false }],
    ['#/studio/abc/compare', { page: 'studio', projectId: 'abc', compare: true }],
  ])('reads %s', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
  });

  it.each(['#/nope', '#/home/extra', '#/studio', '#/studio/abc/other', '#/studio/abc/compare/x'])(
    'does not recognize %s',
    (hash) => {
      expect(parseRoute(hash)).toEqual({ page: 'unknown' });
    },
  );

  it('treats a badly encoded project id as an unknown page', () => {
    expect(parseRoute('#/studio/%E0%A4%A')).toEqual({ page: 'unknown' });
  });

  it('round-trips every route', () => {
    const routes: Route[] = [
      { page: 'home' },
      { page: 'projects' },
      { page: 'studio', projectId: 'a b/c', compare: true },
    ];
    for (const route of routes) expect(parseRoute(hrefTo(route))).toEqual(route);
  });
});

describe('navigation', () => {
  it('updates components when the address changes', async () => {
    const { result } = renderHook(useRoute);
    expect(result.current).toEqual({ page: 'start' });
    await act(async () => {
      navigate({ page: 'guide' });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current).toEqual({ page: 'guide' });
  });

  it('can replace the current entry, so the back button skips it', () => {
    const { result } = renderHook(useRoute);
    const { length } = window.history;
    act(() => navigate({ page: 'home' }, { replace: true }));
    expect(result.current).toEqual({ page: 'home' });
    expect(window.history).toHaveLength(length);
  });
});

import { test as base, expect } from '@playwright/test';
import { FeedLens } from './feedlens';

export { expect };

interface Watch {
  /** Declares a browser error that a test causes on purpose, such as a failing request. */
  allow: (pattern: RegExp) => void;
  /** Addresses outside this server that the page asked for. */
  outside: string[];
}

/**
 * Every test fails on console errors, uncaught exceptions, missing files and requests that leave
 * the server, even when the thing it looks at works.
 */
export const test = base.extend<{ watch: Watch; app: FeedLens }>({
  watch: [
    async ({ context, baseURL }, use) => {
      const problems: string[] = [];
      const allowed: RegExp[] = [];
      const outside: string[] = [];
      const { origin } = new URL(baseURL ?? '');

      context.on('console', (message) => {
        if (message.type() === 'error') problems.push(`console: ${message.text()}`);
      });
      context.on('weberror', (error) => problems.push(`uncaught: ${error.error().message}`));
      context.on('response', (response) => {
        const local = response.url().startsWith(origin);
        if (local && response.status() >= 400) {
          problems.push(`${response.status()}: ${response.url()}`);
        }
      });
      // Tests never touch the real internet. The ones about YouTube replace this with replies.
      await context.route(
        (url) => /^https?:$/.test(url.protocol) && url.origin !== origin,
        (route) => {
          outside.push(route.request().url());
          return route.abort();
        },
      );

      await use({ allow: (pattern) => allowed.push(pattern), outside });

      const unexpected = problems.filter((text) => !allowed.some((pattern) => pattern.test(text)));
      expect(unexpected, 'errors in the browser').toEqual([]);
      expect(outside, 'requests to other sites').toEqual([]);
    },
    { auto: true },
  ],
  app: async ({ page }, use) => use(new FeedLens(page)),
});

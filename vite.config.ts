import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

/**
 * Adds a Content Security Policy to the production HTML.
 *
 * GitHub Pages cannot send custom headers, so the policy ships as a meta tag. The only
 * remote origins allowed are the two used by the optional "Import from YouTube" action,
 * which makes the local-first promise something the browser enforces.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'feedlens:csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
          ([, body = '']) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`,
        );
        const policy = [
          "default-src 'self'",
          `script-src 'self' ${hashes.join(' ')}`.trim(),
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' blob: data:",
          "font-src 'self' data:",
          "connect-src 'self' blob: data: https://www.youtube.com https://i.ytimg.com",
          "worker-src 'self' blob:",
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; ');
        return {
          html,
          tags: [
            {
              tag: 'meta',
              attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
              injectTo: 'head-prepend',
            },
          ],
        };
      },
    },
  };
}

export default defineConfig({
  // The production site is served from https://quangshuynh.github.io/feedlens/
  // Vercel sets VERCEL while it builds, and serves the app from the root of its own address.
  base: process.env.VERCEL ? '/' : '/feedlens/',
  plugins: [react(), contentSecurityPolicy()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    target: 'baseline-widely-available',
    // Sample artwork is loaded on demand, so never inline it into the JavaScript bundle.
    assetsInlineLimit: (file) => (/\.(webp|woff2?)$/.test(file) ? false : undefined),
    // The app is one file on purpose, about 210 kB compressed. GitHub Pages removes the files of
    // the previous version when a new one is published, so a tab that is still open could no longer
    // load a part it had not needed yet.
    chunkSizeWarningLimit: 800,
    // The licenses of bundled libraries and typefaces ask to be passed along with them.
    license: { fileName: 'licenses.txt' },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    // Stylesheets are skipped in unit tests, except where a test reads one as text.
    css: { include: [/\?raw$/], modules: { classNameStrategy: 'non-scoped' } },
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/**/*.d.ts'],
      reporter: ['text-summary', 'html', 'json-summary'],
    },
  },
});

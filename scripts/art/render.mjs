/**
 * Renders the bundled sample artwork.
 *
 *   node scripts/art/render.mjs                            everything
 *   node scripts/art/render.mjs gaming essays/empty-chair  a category and one image
 *   node scripts/art/render.mjs --draft gaming             quick, noisy previews
 *   node scripts/art/render.mjs --sheet out/art gaming     also writes out/art-full.jpg and
 *                                                          out/art-small.jpg contact sheets
 *
 * Options: --out <dir>, --jobs <n>, --angle vulkan|d3d11, --sheet-only
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const modules = resolve(here, '../../node_modules');
const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: resolve(here, '../../src/samples/art') },
    sheet: { type: 'string' },
    'sheet-only': { type: 'boolean', default: false },
    draft: { type: 'boolean', default: false },
    jobs: { type: 'string', default: '3' },
    angle: { type: 'string', default: 'vulkan' },
  },
});
const out = resolve(options.out);

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};

/** Serves the engine, the fonts and the finished images to the renderer page. */
const server = createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
  const [root, rest] = path.startsWith(normalize('/fonts/'))
    ? [modules, path.slice(6)]
    : path.startsWith(normalize('/out/'))
      ? [out, path.slice(4)]
      : [here, path];
  try {
    const body = await readFile(join(root, rest));
    response.writeHead(200, {
      'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({
  // The full browser is needed for hardware WebGL; the headless shell renders on the CPU.
  channel: 'chromium',
  args: [
    `--use-angle=${options.angle}`,
    '--enable-features=Vulkan',
    '--ignore-gpu-blocklist',
    '--enable-gpu',
  ],
});

async function openRenderer() {
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error('  page error:', error.message));
  await page.goto(`${origin}/engine/index.html`);
  await page.waitForFunction(() => 'renderArt' in window);
  return page;
}

const first = await openRenderer();
const all = await first.evaluate(() => window.artKeys());
const keys = positionals.length
  ? all.filter((key) => positionals.some((want) => key === want || key.startsWith(`${want}/`)))
  : all;
const unknown = positionals.filter(
  (want) => !all.some((key) => key === want || key.startsWith(`${want}/`)),
);
if (unknown.length) console.error(`No artwork matches: ${unknown.join(', ')}`);

let failed = unknown.length;
if (!options['sheet-only']) {
  const started = Date.now();
  const queue = [...keys];
  let total = 0;
  const work = async (page) => {
    for (let key = queue.shift(); key; key = queue.shift()) {
      try {
        const result = await page.evaluate(
          ([k, o]) => window.renderArt(k, o),
          [key, { draft: options.draft }],
        );
        const file = join(out, `${key}.webp`);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, Buffer.from(result.data, 'base64'));
        total += result.bytes;
        console.log(
          `${key.padEnd(34)} ${(result.bytes / 1024).toFixed(1).padStart(6)} KB ${(result.ms / 1000).toFixed(1).padStart(6)} s`,
        );
      } catch (error) {
        failed += 1;
        console.error(`${key} failed: ${error.message.split('\n').slice(0, 8).join('\n  ')}`);
      }
    }
  };
  const extra = Math.max(0, Math.min(Number(options.jobs), keys.length) - 1);
  const pages = [first, ...(await Promise.all(Array.from({ length: extra }, openRenderer)))];
  await Promise.all(pages.map(work));
  console.log(
    `${keys.length} images, ${(total / 1024).toFixed(0)} KB, ${((Date.now() - started) / 1000).toFixed(0)} s`,
  );
}

if (options.sheet) {
  const base = resolve(options.sheet);
  await mkdir(dirname(base), { recursive: true });
  // Page screenshots are unreliable with the GPU flags above, so sheets use a plain browser.
  const plain = await chromium.launch();
  const page = await plain.newPage();
  const avatars = keys.length > 0 && keys.every((key) => key.startsWith('avatars/'));
  for (const [suffix, width, columns] of avatars
    ? [
        ['full', 96, 12],
        ['small', 24, 24],
      ]
    : [
        ['full', 470, 4],
        ['small', 168, 8],
      ]) {
    const cells = keys
      .map(
        (key) =>
          `<figure><img src="${origin}/out/${key}.webp"><figcaption>${key}</figcaption></figure>`,
      )
      .join('');
    await page.setViewportSize({ width: columns * (width + 12) + 12, height: 400 });
    await page.setContent(
      `<style>body{margin:12px;display:grid;grid-template-columns:repeat(${columns},${width}px);gap:12px;background:#fff;font:10px sans-serif}figure{margin:0}img{width:100%;display:block;border-radius:${avatars ? '50%' : '8px'}}figcaption{overflow:hidden;white-space:nowrap}</style>${cells}`,
      { waitUntil: 'load' },
    );
    await page.screenshot({
      path: `${base}-${suffix}.jpg`,
      type: 'jpeg',
      quality: 90,
      fullPage: true,
    });
  }
  await plain.close();
  console.log(`Contact sheets: ${base}-full.jpg, ${base}-small.jpg`);
}

await browser.close();
server.close();
process.exitCode = failed ? 1 : 0;

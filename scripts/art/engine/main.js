import { scenes } from '../scenes/index.js';
import { Board } from './board.js';
import { Tracer } from './tracer.js';

const FONTS = [
  ['Anton', '@fontsource/anton/files/anton-latin-400-normal.woff2', {}],
  ['Bebas Neue', '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2', {}],
  [
    'Permanent Marker',
    '@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff2',
    {},
  ],
  [
    'Archivo',
    '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2',
    { weight: '100 900', stretch: '62% 125%' },
  ],
  [
    'Playfair Display',
    '@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2',
    { weight: '400 900' },
  ],
];

const ready = Promise.all(
  FONTS.map(async ([family, file, descriptors]) => {
    const face = new FontFace(family, `url(/fonts/${file})`, descriptors);
    document.fonts.add(await face.load());
  }),
);

let tracer;

async function toBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

/** Encodes as WebP, stepping the quality down only if the file would exceed its budget. */
async function encode(canvas, budget) {
  let blob;
  for (const quality of [0.9, 0.86, 0.82, 0.78, 0.74, 0.7, 0.64, 0.58, 0.52]) {
    blob = await canvas.convertToBlob({ type: 'image/webp', quality });
    if (blob.size <= budget) break;
  }
  return blob;
}

window.artKeys = () => Object.keys(scenes);

window.renderArt = async (key, { draft = false } = {}) => {
  await ready;
  const scene = scenes[key];
  if (!scene) throw new Error(`Unknown artwork: ${key}`);
  const started = performance.now();
  const [width, height] = scene.size ?? [768, 432];
  const board = new Board(width, height);
  if (scene.glsl) {
    tracer ??= new Tracer();
    const spp = draft ? 160 : (scene.spp ?? 1600);
    board.image(await tracer.render(scene, width, height, spp));
  }
  scene.post?.(board);
  const blob = await encode(board.canvas, (scene.budget ?? 44) * 1024);
  return {
    data: await toBase64(blob),
    bytes: blob.size,
    ms: Math.round(performance.now() - started),
  };
};

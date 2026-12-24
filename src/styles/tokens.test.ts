import { describe, expect, it } from 'vitest';
import { contrastRatio, type Rgb } from '@/media/lens';
import css from './tokens.css?raw';

type Tokens = Record<string, string>;

function tokensOf(selector: string): Tokens {
  const start = css.indexOf(selector);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries(
    [...body.matchAll(/--fl-([\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [
      name,
      value.trim(),
    ]),
  );
}

function rgb(value: string | undefined): Rgb {
  const channels = /^#(..)(..)(..)$/.exec(value ?? '');
  if (!channels) throw new Error(`Expected a six digit color, got ${value}`);
  const [, red = '', green = '', blue = ''] = channels;
  return [parseInt(red, 16), parseInt(green, 16), parseInt(blue, 16)];
}

/** The color of a see-through fill once it lies on a surface. */
function blend(fill: string | undefined, surface: Rgb): Rgb {
  const parts = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(fill ?? '')?.slice(1);
  if (!parts) throw new Error(`Expected a see-through color, got ${fill}`);
  const [red = 0, green = 0, blue = 0, alpha = 0] = parts.map(Number);
  const mix = (over: number, under: number) => Math.round(over * alpha + under * (1 - alpha));
  return [mix(red, surface[0]), mix(green, surface[1]), mix(blue, surface[2])];
}

const themes = {
  dark: tokensOf("[data-theme='dark']"),
  light: tokensOf("[data-theme='light']"),
};

const NEUTRAL = [
  'rail',
  'panel',
  'well',
  'field',
  'raised',
  'float',
  'stage',
  'line',
  'line-strong',
  'stage-line',
  'text',
  'text-2',
  'text-3',
  'stage-text',
  'stage-text-2',
  'ink',
  'ink-hover',
  'on-ink',
];

describe.each(Object.entries(themes))('%s theme', (_, tokens) => {
  it.each(NEUTRAL)('%s is a true gray', (name) => {
    const [red, green, blue] = rgb(tokens[name]);
    expect([green, blue]).toEqual([red, red]);
  });

  it.each([
    ['text', 'panel'],
    ['text-2', 'panel'],
    ['text-3', 'panel'],
    ['text-3', 'rail'],
    ['text-2', 'well'],
    ['text-3', 'well'],
    ['text-2', 'float'],
    ['text-3', 'float'],
    ['stage-text', 'stage'],
    ['stage-text-2', 'stage'],
    ['on-ink', 'ink'],
    ['accent-text', 'panel'],
    ['accent-text', 'float'],
    ['danger-text', 'panel'],
    ['danger-text', 'float'],
  ])('%s is readable on %s', (text, surface) => {
    expect(contrastRatio(rgb(tokens[text]), rgb(tokens[surface]))).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['text-2', 'fill', 'float'],
    ['text-2', 'fill-strong', 'float'],
    ['text-2', 'fill-strong', 'panel'],
  ])('%s is readable on a row with %s on %s', (text, fill, surface) => {
    const row = blend(tokens[fill], rgb(tokens[surface]));
    expect(contrastRatio(rgb(tokens[text]), row)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['panel', 'well', 'float', 'stage'])('the accent stands out on %s', (surface) => {
    const minimum = surface === 'stage' ? 2.4 : 3;
    expect(contrastRatio(rgb(tokens.accent), rgb(tokens[surface]))).toBeGreaterThanOrEqual(minimum);
  });
});

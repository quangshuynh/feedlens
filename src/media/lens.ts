/**
 * Inspection lenses: ways of looking at a layout that reveal contrast, tonal structure and
 * how much a design depends on colour. They describe an image and never score it.
 *
 * Each lens exists twice, with the same maths: as an SVG filter for the live preview and as a
 * pixel operation for exported images. A shared definition keeps the two in agreement.
 */
export type LensMode =
  'none' | 'grayscale' | 'values' | 'twotone' | 'protanopia' | 'deuteranopia' | 'tritanopia';

export interface LensSettings {
  mode: LensMode;
  /** Where two-tone splits dark from light, from 0 to 1 in perceived brightness. */
  threshold: number;
  /** Blur radius in preview pixels. */
  blur: number;
}

export const NO_LENS: LensSettings = { mode: 'none', threshold: 0.5, blur: 0 };
export const MAX_BLUR = 12;
export const VALUE_STEPS = 5;

/** Three rows of red, green and blue weights, applied to linear light. */
type ColorMatrix = readonly [number, number, number][];

const LUMINANCE: ColorMatrix = [
  [0.2126, 0.7152, 0.0722],
  [0.2126, 0.7152, 0.0722],
  [0.2126, 0.7152, 0.0722],
];

/**
 * Full-severity matrices from Machado, Oliveira and Fernandes, "A Physiologically-based Model
 * for Simulation of Color Vision Deficiency" (2009).
 */
const VISION: Record<'protanopia' | 'deuteranopia' | 'tritanopia', ColorMatrix> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

export function lensMatrix(mode: LensMode): ColorMatrix | null {
  if (mode === 'none') return null;
  return mode in VISION ? VISION[mode as keyof typeof VISION] : LUMINANCE;
}

export function isLensActive({ mode, blur }: LensSettings): boolean {
  return mode !== 'none' || blur > 0;
}

/** Formats a matrix for an SVG `feColorMatrix`, leaving transparency alone. */
export function toFilterMatrix(matrix: ColorMatrix): string {
  return [...matrix.map((row) => `${row.join(' ')} 0 0`), '0 0 0 1 0'].join(' ');
}

const TO_LINEAR = Float32Array.from({ length: 256 }, (_, index) => {
  const value = index / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});

function toEncoded(linear: number): number {
  const value = Math.min(1, Math.max(0, linear));
  return value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
}

const ENCODE_STEPS = 4096;
const TO_BYTE = Uint8ClampedArray.from({ length: ENCODE_STEPS + 1 }, (_, index) =>
  Math.round(toEncoded(index / ENCODE_STEPS) * 255),
);

function toByte(linear: number): number {
  return TO_BYTE[Math.round(Math.min(1, Math.max(0, linear)) * ENCODE_STEPS)] as number;
}

type Pixels = Pick<ImageData, 'data' | 'width' | 'height'>;

function blurPass(
  source: Uint8ClampedArray,
  target: Uint8ClampedArray,
  lines: number,
  length: number,
  step: number,
  lineStep: number,
  radius: number,
) {
  const span = radius * 2 + 1;
  for (let line = 0; line < lines; line += 1) {
    const start = line * lineStep;
    for (let channel = 0; channel < 4; channel += 1) {
      const at = (index: number) =>
        source[start + Math.min(length - 1, Math.max(0, index)) * step + channel] as number;
      let sum = 0;
      for (let index = -radius; index <= radius; index += 1) sum += at(index);
      for (let index = 0; index < length; index += 1) {
        target[start + index * step + channel] = sum / span;
        sum += at(index + radius + 1) - at(index - radius);
      }
    }
  }
}

/** Three box blurs in each direction, which is very close to a Gaussian of the same radius. */
export function blurPixels({ data, width, height }: Pixels, radius: number): void {
  const box = Math.round((Math.sqrt(4 * radius * radius + 1) - 1) / 2);
  if (box < 1) return;
  const buffer = new Uint8ClampedArray(data.length);
  for (let pass = 0; pass < 3; pass += 1) {
    blurPass(data, buffer, height, width, 4, width * 4, box);
    blurPass(buffer, data, width, height, width * 4, 4, box);
  }
}

/** Applies a lens to raw pixels in place. `scale` is the export size relative to the preview. */
export function applyLens(pixels: Pixels, settings: LensSettings, scale = 1): void {
  if (settings.blur > 0) blurPixels(pixels, settings.blur * scale);
  const matrix = lensMatrix(settings.mode);
  if (!matrix) return;

  const { data } = pixels;
  const [[rr, rg, rb], [gr, gg, gb], [br, bg, bb]] = matrix as [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  const { mode } = settings;
  const threshold = settings.threshold * 255;
  for (let index = 0; index < data.length; index += 4) {
    const red = TO_LINEAR[data[index] as number] as number;
    const green = TO_LINEAR[data[index + 1] as number] as number;
    const blue = TO_LINEAR[data[index + 2] as number] as number;
    let first = toByte(red * rr + green * rg + blue * rb);
    let second = first;
    let third = first;
    if (mode === 'twotone') {
      first = second = third = first >= threshold ? 255 : 0;
    } else if (mode === 'values') {
      const step = Math.min(VALUE_STEPS - 1, Math.floor((first / 255) * VALUE_STEPS));
      first = second = third = Math.round((step / (VALUE_STEPS - 1)) * 255);
    } else if (mode !== 'grayscale') {
      second = toByte(red * gr + green * gg + blue * gb);
      third = toByte(red * br + green * bg + blue * bb);
    }
    data[index] = first;
    data[index + 1] = second;
    data[index + 2] = third;
  }
}

export type Rgb = readonly [number, number, number];

export function relativeLuminance([red, green, blue]: Rgb): number {
  return (
    0.2126 * (TO_LINEAR[red] as number) +
    0.7152 * (TO_LINEAR[green] as number) +
    0.0722 * (TO_LINEAR[blue] as number)
  );
}

/** The WCAG contrast ratio between two colours, from 1 (identical) to 21 (black on white). */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const [light, dark] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return ((light as number) + 0.05) / ((dark as number) + 0.05);
}

/** The average colour of a small square, which avoids sampling a single noisy pixel. */
export function averageColor(pixels: Pixels, x: number, y: number, radius = 2): Rgb {
  const total = [0, 0, 0];
  let count = 0;
  const { data, width, height } = pixels;
  for (let row = Math.max(0, y - radius); row <= Math.min(height - 1, y + radius); row += 1) {
    for (let col = Math.max(0, x - radius); col <= Math.min(width - 1, x + radius); col += 1) {
      const index = (row * width + col) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        total[channel] = (total[channel] as number) + (data[index + channel] as number);
      }
      count += 1;
    }
  }
  return total.map((sum) => Math.round(sum / Math.max(1, count))) as unknown as Rgb;
}

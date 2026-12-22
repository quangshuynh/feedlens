import { InvalidDataError, normalizeProject } from './normalize';
import { assetIdsIn, refsInDoc } from './project';
import { toFileName } from './text';
import type { Asset, Project } from './types';

/**
 * The portable project format: readable JSON with images embedded as base64, so a project can
 * move between browsers and computers as a single file.
 */
export const PROJECT_FILE_FORMAT = 'feedlens-project';
export const PROJECT_FILE_VERSION = 1;
export const PROJECT_FILE_EXTENSION = '.feedlens.json';
/** Browsers cannot hold much longer texts, and a file is read as a single one. */
export const MAX_PROJECT_FILE_BYTES = 400 * 1024 ** 2;

interface EmbeddedAsset {
  name: string;
  mime: string;
  width: number;
  height: number;
  data: string;
}

interface ProjectFile {
  format: typeof PROJECT_FILE_FORMAT;
  formatVersion: number;
  exportedAt: string;
  project: Project;
  assets: Record<string, EmbeddedAsset>;
}

export interface ImportedProject {
  project: Project;
  assets: Asset[];
  /** Images the project refers to that were not in the file, or could not be read. */
  missingImages: number;
}

const CHUNK = 0x8000;

export function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK));
  }
  return btoa(binary);
}

export function fromBase64(text: string): ArrayBuffer {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

/** Whether a file with these images could be opened again. Base64 makes them a third larger. */
export function fitsInProjectFile(assets: readonly Asset[]): boolean {
  const bytes = assets.reduce((sum, { data }) => sum + data.byteLength, 0);
  return (bytes * 4) / 3 < MAX_PROJECT_FILE_BYTES * 0.95;
}

export function serializeProject(project: Project, assets: readonly Asset[]): string {
  const needed = assetIdsIn(refsInDoc(project.doc));
  const file: ProjectFile = {
    format: PROJECT_FILE_FORMAT,
    formatVersion: PROJECT_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    project,
    assets: Object.fromEntries(
      assets
        .filter((asset) => needed.has(asset.id))
        .map(({ id, name, mime, width, height, data }) => [
          id,
          { name, mime, width, height, data: toBase64(data) },
        ]),
    ),
  };
  return JSON.stringify(file);
}

export function projectFileName(project: Project): string {
  return `${toFileName(project.name)}${PROJECT_FILE_EXTENSION}`;
}

function readAsset(id: string, value: unknown): Asset | null {
  if (!/^[\w-]{1,64}$/.test(id) || typeof value !== 'object' || value === null) return null;
  const { name, mime, width, height, data } = value as Partial<EmbeddedAsset>;
  if (typeof data !== 'string' || typeof mime !== 'string') return null;
  if (!/^image\/(png|jpeg|webp|avif)$/.test(mime)) return null;
  try {
    return {
      id,
      name: typeof name === 'string' ? name.slice(0, 200) : 'image',
      mime,
      width: typeof width === 'number' && width > 0 ? width : 0,
      height: typeof height === 'number' && height > 0 ? height : 0,
      data: fromBase64(data),
    };
  } catch {
    return null;
  }
}

export function parseProjectFile(contents: string): ImportedProject {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    throw new InvalidDataError(
      'This file is damaged or is not a FeedLens project. Choose a file that ends in .feedlens.json.',
    );
  }
  const file = (parsed ?? {}) as Partial<ProjectFile>;
  if (file.format !== PROJECT_FILE_FORMAT) {
    throw new InvalidDataError(
      'This is not a FeedLens project. Choose a file that ends in .feedlens.json.',
    );
  }
  if (typeof file.formatVersion !== 'number' || file.formatVersion > PROJECT_FILE_VERSION) {
    throw new InvalidDataError(
      'This file was made with a newer version of FeedLens. Reload the page to update, then try again.',
    );
  }

  const project = normalizeProject(file.project);
  const needed = assetIdsIn(refsInDoc(project.doc));
  const embedded = typeof file.assets === 'object' && file.assets !== null ? file.assets : {};
  const assets = Object.entries(embedded)
    .filter(([id]) => needed.has(id))
    .map(([id, value]) => readAsset(id, value))
    .filter((asset) => asset !== null);
  return { project, assets, missingImages: needed.size - assets.length };
}

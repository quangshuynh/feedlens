import { useCallback, useEffect } from 'react';
import { create } from 'zustand';
import { assetIdOf } from '@/core/project';
import type { Asset, ImageRef } from '@/core/types';
import { sampleUrl } from '@/samples/art';
import { getRepository } from '@/storage';

/** A usable address, null when the image is gone from storage, undefined while loading. */
type ImageUrl = string | null | undefined;

const useImages = create<{ urls: Record<string, ImageUrl> }>(() => ({ urls: {} }));
const loading = new Set<string>();

function register(id: string, url: string | null): void {
  useImages.setState(({ urls }) => ({ urls: { ...urls, [id]: url } }));
}

function objectUrl(asset: Asset): string {
  return URL.createObjectURL(new Blob([asset.data], { type: asset.mime }));
}

/** Images that were not found are looked for again, because an import may have brought them back. */
async function load(id: string): Promise<void> {
  if (loading.has(id) || useImages.getState().urls[id]) return;
  loading.add(id);
  try {
    const asset = await (await getRepository()).getAsset(id);
    register(id, asset ? objectUrl(asset) : null);
  } catch {
    register(id, null);
  } finally {
    loading.delete(id);
  }
}

/** Stores an uploaded image and makes it available straight away. */
export async function storeImage(asset: Asset): Promise<ImageRef> {
  await (await getRepository()).saveAsset(asset);
  // An image that was missing until now becomes visible again wherever it is used.
  if (!useImages.getState().urls[asset.id]) register(asset.id, objectUrl(asset));
  return `asset:${asset.id}`;
}

function lookUp(urls: Record<string, ImageUrl>, ref: ImageRef | null): ImageUrl {
  if (!ref) return null;
  const id = assetIdOf(ref);
  return id === null ? sampleUrl(ref) : urls[id];
}

/** Loads the given images and returns a function that finds their addresses. */
export function useImageUrls(
  refs: readonly (ImageRef | null)[],
): (ref: ImageRef | null) => ImageUrl {
  const urls = useImages((state) => state.urls);
  const key = refs.filter((ref) => ref?.startsWith('asset:')).join(' ');
  useEffect(() => {
    for (const ref of key.split(' ')) if (ref) void load(ref.slice('asset:'.length));
  }, [key]);
  return useCallback((ref) => lookUp(urls, ref), [urls]);
}

export function useImageUrl(ref: ImageRef | null): ImageUrl {
  return useImageUrls([ref])(ref);
}

/** Waits until every image has either loaded or turned out to be missing. */
export async function loadImages(
  refs: Iterable<ImageRef>,
): Promise<(ref: ImageRef | null) => ImageUrl> {
  const ids = [...refs].map(assetIdOf).filter((id) => id !== null);
  await Promise.all(ids.map(load));
  const { urls } = useImages.getState();
  return (ref) => lookUp(urls, ref);
}

export function forgetImages(): void {
  for (const url of Object.values(useImages.getState().urls)) if (url) URL.revokeObjectURL(url);
  useImages.setState({ urls: {} });
}

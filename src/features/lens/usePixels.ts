import { useEffect, useState } from 'react';

/** Wide enough to hit small details, and small enough to read in an instant. */
const SAMPLE_WIDTH = 1280;

/** The pixels of an image that is already on this device. Null until they are ready. */
export function usePixels(url: string | null | undefined): ImageData | null {
  const [loaded, setLoaded] = useState<{ url: string; pixels: ImageData } | null>(null);
  useEffect(() => {
    if (!url) return;
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, SAMPLE_WIDTH / image.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      setLoaded({ url, pixels: context.getImageData(0, 0, canvas.width, canvas.height) });
    };
    image.src = url;
    return () => {
      image.onload = null;
    };
  }, [url]);
  return loaded && loaded.url === url ? loaded.pixels : null;
}

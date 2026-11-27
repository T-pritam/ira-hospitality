import type { ImageMetadata } from 'astro';

// Every image from the source site, keyed by file name (e.g. "nest-wall.jpg").
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/img/*.{jpg,jpeg,png}', {
  eager: true,
});

export const images: Record<string, ImageMetadata> = Object.fromEntries(
  Object.entries(files).map(([path, mod]) => [path.split('/').pop()!, mod.default]),
);

export function img(name: string): ImageMetadata {
  const found = images[name];
  if (!found) throw new Error(`Missing image: ${name}`);
  return found;
}

/** A local file name from src/assets/img, or an image uploaded in the admin (object storage URL). */
export type ImageSrc = string | { url: string; width: number; height: number };

/**
 * Props for <Picture>/getImage() from either kind of image. Admin uploads are
 * remote: Astro downloads and optimises them at build time (AVIF/WebP, srcset),
 * exactly like local files, as long as their host is allowed in astro.config.
 */
export function pic(src: ImageSrc): { src: ImageMetadata } | { src: string; width: number; height: number } {
  return typeof src === 'string' ? { src: img(src) } : { src: src.url, width: src.width, height: src.height };
}

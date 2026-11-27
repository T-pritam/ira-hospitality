// Portfolio projects, managed in the IRA admin.
// `npm run build` refreshes projects.json from the admin API first
// (scripts/sync-content.mjs) and falls back to the saved snapshot.
import raw from './projects.json';
import type { ImageSrc } from './images';

export type GalleryItem = { src: ImageSrc; alt: string; span?: 'full' | 'half' };

export type Project = {
  slug: string;
  name: string;
  category: string;
  tags: string[];
  headline: string;
  summary: string;
  location?: string;
  cover?: ImageSrc; // card thumbnail; undefined = no image yet
  gallery: GalleryItem[];
};

type RawImage = { url: string; width: number | null; height: number | null; alt?: string };
type RawProject = {
  slug: string;
  name: string;
  category: string;
  tags: string[];
  location?: string | null;
  headline: string;
  summary: string;
  cover: RawImage | null;
  gallery: (RawImage & { span?: 'full' | 'half' })[];
};

const remote = (i: RawImage): ImageSrc => ({ url: i.url, width: i.width ?? 1600, height: i.height ?? 1200 });

// Already published-only and in the order chosen in the admin.
export const projects: Project[] = (raw as RawProject[]).map((p) => ({
  slug: p.slug,
  name: p.name,
  category: p.category,
  tags: p.tags,
  headline: p.headline,
  summary: p.summary,
  location: p.location || undefined,
  cover: p.cover ? remote(p.cover) : undefined,
  gallery: p.gallery.map((g) => ({ src: remote(g), alt: g.alt ?? '', span: g.span ?? 'half' })),
}));

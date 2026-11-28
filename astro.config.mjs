import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';

// Project images are uploaded in the IRA admin and served from object storage.
// Astro optimises them at build time (AVIF/WebP + srcset) only for allowed
// hosts: allow whichever hosts the synced project data uses (no hardcoded
// domain), plus PUBLIC_MEDIA_URL if set.
function mediaHosts() {
  const hosts = new Set();
  try {
    const projects = JSON.parse(readFileSync(new URL('./src/data/projects.json', import.meta.url), 'utf8'));
    for (const p of projects) for (const i of [p.cover, ...(p.gallery ?? [])]) if (i?.url) hosts.add(new URL(i.url).host);
  } catch {}
  if (process.env.PUBLIC_MEDIA_URL) hosts.add(new URL(process.env.PUBLIC_MEDIA_URL).host);
  return [...hosts].map((h) => {
    const [hostname, port] = h.split(':');
    return { protocol: 'https', hostname, ...(port ? { port } : {}) };
  });
}

export default defineConfig({
  site: 'https://www.irahospitality.co.in',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto', format: 'directory' },
  integrations: [
    sitemap({
      // Application forms are utility pages, keep them out of the sitemap
      filter: (page) => !page.includes('/careers/apply/') && !page.includes('/404') && !/\/admin\/?$/.test(page),
    }),
  ],
  image: { responsiveStyles: false, remotePatterns: mediaHosts() },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});

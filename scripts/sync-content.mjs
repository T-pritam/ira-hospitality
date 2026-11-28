// Pulls the content managed in the IRA admin (job openings, projects, and whether
// any blog post is live) into src/data/*.json before a build. Never fails the build: if the API is slow,
// down, or PUBLIC_API_BASE is not set, the last saved snapshot is used.
import { readFile, writeFile } from 'node:fs/promises';

// Load .env for local builds (Vercel/CI provide real env vars).
try {
  for (const line of (await readFile(new URL('../.env', import.meta.url), 'utf8')).split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const API = (process.env.PUBLIC_API_BASE || '').replace(/\/$/, '');

// Build stamp: the admin reads /build.json from the live site to know when a
// rebuild it requested is live (any build that started after a change includes it).
await writeFile(new URL('../public/build.json', import.meta.url), JSON.stringify({
  builtAt: new Date().toISOString(),
  commit: process.env.VERCEL_GIT_COMMIT_SHA || process.env.COMMIT_REF || null,
}) + '\n');

async function get(path) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 45000);
  try {
    const res = await fetch(`${API}${path}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

async function sync(name, path, file, valid, shape = (d) => d) {
  if (!API) return console.warn(`[sync-content] PUBLIC_API_BASE not set: using saved ${name} snapshot`);
  try {
    const data = await get(path);
    if (!valid(data)) throw new Error('unexpected response');
    const out = shape(data);
    await writeFile(new URL(`../src/data/${file}`, import.meta.url), JSON.stringify(out, null, 2) + '\n');
    console.log(`[sync-content] saved ${Array.isArray(out) ? `${out.length} ${name}` : `${name}: ${JSON.stringify(out)}`}`);
  } catch (e) {
    console.warn(`[sync-content] using saved ${name} snapshot (${e.message})`);
  }
}

const isArr = (d) => Array.isArray(d);
await sync('jobs', '/jobs', 'jobs.json', (d) => isArr(d) && d.every((j) => j._id && j.title));
await sync('projects', '/projects', 'projects.json', (d) => isArr(d) && d.every((p) => p.slug && p.name && Array.isArray(p.gallery)));
await sync('blog status', '/blogs?limit=1', 'blog-status.json', (d) => d && typeof d.total === 'number', (d) => ({ livePosts: d.total }));

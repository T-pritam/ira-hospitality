import raw from './jobs.json';

// Job listings come from the IRA admin (GET /jobs). `npm run build` refreshes
// jobs.json first (scripts/sync-content.mjs) and falls back to the saved snapshot.

type RawJob = {
  _id: string;
  title: string;
  location: string;
  type: string;
  description: string;
  requirements: string[];
  isActive?: boolean;
  department?: string | null;
  closesAt?: string | null;
  postedAt: string;
};

export type Job = {
  id: string;
  title: string;
  location: string;
  type: string;
  department?: string;
  posted: Date;
  description: string[]; // lines; blank lines dropped
  requirements: string[];
};

const clean = (s: string) => s.replace(/^\s*[-•]\s*/, '').trim();

export const jobs: Job[] = (raw as RawJob[])
  .filter((j) => j.isActive !== false && !(j.closesAt && new Date(j.closesAt) <= new Date()))
  .map((j) => ({
    id: j._id,
    title: j.title.trim(),
    location: j.location,
    type: j.type,
    department: j.department?.trim() || undefined,
    posted: new Date(j.postedAt),
    description: j.description.split('\n').map(clean).filter(Boolean),
    requirements: j.requirements.map(clean).filter(Boolean),
  }))
  .sort((a, b) => b.posted.getTime() - a.posted.getTime());

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

// Splits "Label: value" lines so the label can be styled.
export function splitLabel(line: string): [string | null, string] {
  const m = line.match(/^([A-Z][A-Za-z&/()' ]{1,40}):\s*(.*)$/);
  return m ? [m[1], m[2]] : [null, line];
}

/** Roles grouped by department (set in the admin), largest first; roles without one go last. */
export function jobGroups(list: Job[] = jobs) {
  if (!list.some((j) => j.department)) return [];
  const map = new Map<string, Job[]>();
  for (const j of list) {
    const k = j.department ?? '';
    map.set(k, [...(map.get(k) ?? []), j]);
  }
  return [...map.entries()]
    .sort(([a, x], [b, y]) => Number(!a) - Number(!b) || y.length - x.length || a.localeCompare(b))
    .map(([name, items]) => ({ name: name || 'Other roles', slug: (name || 'other').toLowerCase().replace(/[^a-z0-9]+/g, '-'), items }));
}

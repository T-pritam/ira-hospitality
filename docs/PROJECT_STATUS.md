# IRA Hospitality: website + admin, build record and roadmap

Status as of **28 Nov 2026**: live on the real domains and ready for the client demo.
**2 Dec 2026:** hosting moved from Vercel to the team's VPS (Mumbai). Database and files did not move. See section 7.
This document covers what was built, how the pieces fit, how to operate them, and what is
left (before the demo, after it, and for the move to IRA's own servers).

> This repo is **public**. Never add passwords, keys, connection strings, applicant data or
> exports here. Secrets live in the hosting dashboard and in the team's private store.

---

## 1. The system at a glance

| Part | What | Where |
|---|---|---|
| **Website** | Astro 5 static site (this repo, `T-pritam/ira-hospitality`, public) | https://www.irahospitality.co.in (the bare domain redirects to `www`) |
| **Admin + API** | Next.js 16 app: admin panel + the public API the website calls (`T-pritam/ira-admin`, private) | https://admin.irahospitality.co.in |
| **Database** | PostgreSQL on Supabase (Mumbai, `ap-south-1`) | Supabase project |
| **Files** | Cloudflare R2 (S3 API): `ira-private` (resumes, signed links only), `ira-public` (project and blog images) | Cloudflare |
| **Hosting** | Team VPS in Mumbai (nginx + PM2), since 2 Dec 2026. Was Vercel `bom1` | Server details: `deploy/vps/README.md` in `ira-admin` (private) |
| **DNS** | GoDaddy: `@`, `www`, `admin` A records to the VPS. Email records untouched | GoDaddy |

```
Visitor ──> www.irahospitality.co.in (static, VPS nginx)
              │  forms, blog, resume upload (browser → API)
              ▼
            admin.irahospitality.co.in/api  ──> Supabase Postgres
              │                              └─> R2 (resumes: signed PUT/GET; images: public)
              │  local rebuild hook on project/job changes
              ▼
            rebuild of the website on the VPS (build pulls /jobs, /projects, blog count)
```

**What is live and what needs a rebuild**
- Instant: applications, enquiries, blog posts (views and clicks).
- After a rebuild: projects, jobs, and the Blog menu link. The admin triggers the rebuild
  itself (rebuild hook), groups bursts of edits, and confirms when it is live. A rebuild is
  live in about 6–10 s.

---

## 2. What was built

### Website (this repo): integration work only, the design was already approved
- `scripts/sync-content.mjs` (prebuild) saves `/jobs`, `/projects` and the live-blog count into
  `src/data/*.json`, and writes `public/build.json` (the build stamp the admin reads). It never
  fails the build: the committed snapshots are the fallback.
- Project cards, project pages and the home ring are built from admin data. Remote images
  are optimised at build time (`pic()` in `src/data/images.ts`, hosts auto-allowed in
  `astro.config.mjs`).
- Careers: roles grouped by department with filter chips (when departments are set), and
  closed jobs are left out.
- Apply form: compact layout. The resume goes straight to storage (`resume-upload` → `PUT`),
  then the application is sent as JSON. The chosen file shows as a card with Replace and Remove.
- Contact forms go to `POST /contacts`. The blog list and posts are read live; a view counts
  once per browser, and card clicks are counted.
- The Blog link shows only while at least one post is live.
- `/admin` forwards to the admin (the address comes from `PUBLIC_API_BASE`).
- Section 6 items done: Facebook removed, and the header bar sits ~0.2 cm lower.

### Admin (`ira-admin`)
- **Login**: one shared login (per the brief). JWT cookie sessions; changing the password
  signs out other sessions.
- **Dashboard**: totals, applications per day, top roles, latest applications and enquiries,
  and a "New" menu on phones.
- **Projects**: bulk image upload (resized in the browser to WebP, max 2400 px), drag to
  reorder the gallery and the projects, full/half image widths, cover, full-page preview
  (desktop and phone), show/hide.
- **Job openings**: create, edit, duplicate, hide; department; optional closing date (the job
  leaves the site automatically).
- **Applications**:
  - role list with counts, search by name, email or mobile, filters (status, recent or older
    than N days, new since the last visit)
  - detail panel with the resume (view or download), call and WhatsApp buttons, and status
  - bulk select (or all matching) to change status, export to Excel, or download resumes as zips
    (300 per part)
- **Enquiries**: Inbox, Unread, Replied and Archived views; notes; call, WhatsApp and email reply.
- **Blog**: plain-text posts with a cover image, views and clicks.
- **Ctrl+K search** across applicants, jobs, projects, enquiries and posts.
- **Live-site status pill**: publishing → updating → "Website updated", plus "Publish now" and
  retry. It confirms through `<SITE_URL>/build.json`.
- **Health**: `/api/health` (public), and `/api/admin/health/storage` (admin only, reports which
  storage settings are set and whether the buckets work, never the values).
- **Daily cron** `/api/cron/daily` (00:05 IST): rebuilds the site when a job's closing date has
  passed, and flushes pending publishes.
- DB migrations `db/migrations/001–005`. The scripts refuse a non-local database unless
  `CONFIRM_REMOTE=yes` is set.

### Data migration from the old admin
- Source: the old Render/MongoDB API (no source code was available; the export works through its
  admin API).
- Migrated: **4,536 applications with 4,536 resumes**, 25 jobs, 14 enquiries, 0 blog posts
  (none existed), and the 9 portfolio projects (seeded with their images).
- The handoff's "≈ 44,880 applications" was not real: the old admin itself holds 4,536.
- 2,494 applications belong to jobs that were deleted in the old admin, so their role shows as
  "Job removed (old admin)". One resume is an encrypted (rights-protected) Word file and is
  kept as `.bin`.
- Final catch-up done after the DNS switch (28 Nov). A dry run confirms the new database has
  every record.
- Tooling (`export_old_api`, `import_postgres` (idempotent), `migrate_resumes` / `upload_resumes`
  (resumable), `build_backup_bundle`) and the backups (Excel, resumes zip, `pg_dump`) are
  kept **outside the repos** because they contain personal data.

---

## 3. Configuration (names only; values live in the server's env folder, never in git or GitHub)

**ira-admin**
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Supabase **transaction pooler** (port 6543) |
| `DATABASE_URL_DIRECT` | Session pooler (5432), for migrations only (optional on Vercel) |
| `SESSION_SECRET` | 32+ random characters |
| `CORS_ORIGINS` | `https://www.irahospitality.co.in,https://irahospitality.co.in,https://ira-hospitality.vercel.app` |
| `SITE_URL` | `https://www.irahospitality.co.in` (links and build confirmation) |
| `REBUILD_WEBHOOK_URL` | The local rebuild hook on the VPS (loopback address + token) |
| `S3_ENDPOINT` | `https://<R2 account id>.r2.cloudflarestorage.com` |
| `S3_REGION` | `auto` |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | R2 API token |
| `S3_BUCKET_PRIVATE` / `S3_BUCKET_PUBLIC` | `ira-private` / `ira-public` |
| `S3_PUBLIC_BASE_URL` | Public bucket URL (r2.dev today) |
| `CRON_SECRET` | Locks `/api/cron/daily` (called by the server's cron at 00:05 IST) |

**ira-hospitality**
| Variable | Purpose |
|---|---|
| `PUBLIC_API_BASE` | `https://admin.irahospitality.co.in/api` (read at **build** time, so redeploy after a change) |

The R2 `ira-private` CORS allows `PUT` from the www and bare domains, the old vercel.app URL and
`http://localhost:4321`.

---

## 4. Operating it

- **Content changes**: edit in the admin. Projects and jobs publish themselves; watch the status
  pill at the top right.
- **Admin password**: Profile → change password (min 8 characters). The emergency reset is
  `scripts/set-admin-password.mjs` in `ira-admin`.
- **Exports**: Applications → Export Excel / Download resumes (with any filter or selection).
- **New DB migration**: apply it to Supabase **before** deploying code that needs it
  (`CONFIRM_REMOTE=yes npm run db:migrate` in `ira-admin`). The migrations are additive.
- **Something broken?**
  - Image uploads or resumes failing: open `/api/admin/health/storage` while signed in.
  - Forms failing on the website: check that `CORS_ORIGINS` includes the site's origin, then
    redeploy the admin.
  - Site not updating: check the build logs on the server (`deploy/vps/README.md` in `ira-admin`), and GitHub → Actions.
- **Local development**: Docker Postgres + RustFS (S3) for the admin, and `npm run dev` for the
  site with `PUBLIC_API_BASE=http://localhost:3000/api`. Never point tests at production.

---

## 5. Before the demo (must do)

1. **Change the admin password.** The temporary one is still active on the live admin.
2. **Feu project**: it has no cover or gallery, so its card shows a placeholder. Upload images,
   or turn off "Show on website" for the demo.
3. Optional:
   - Set **departments** on the 25 jobs, so Careers shows the department filters.
   - Add 20–25 projects, as the client planned for the Emaar pitch.

## 6. Right after the demo

- **29 Nov**: one last check of the old API for stragglers. Run the export plus an import dry
  run; the expectation is 0 new.
- **~5 Dec**: shut down the old Render backend, MongoDB and the old AWS hosting, after the client
  confirms. Keep the local backups.
- **Section 6**, waiting on the client:
  - where "chef" becomes "entrepreneur"
  - the high-res logo, and which container to remove
  - the WhatsApp number (floating button on desktop and mobile)
  - the new address and phone number
  - the LinkedIn URL for the footer
  - the exact studio email domain
  - the wording and spelling fixes
- Move both repos into the **IRA GitHub organisation** (from the handoff). Re-link the Vercel
  projects after the move.
- Security tidy-up:
  - Rotate the R2 API token and the Supabase DB password (they passed through several
    hands during setup).
  - Set `CRON_SECRET`.
- Lighthouse re-check after the integration (target: high 90s mobile, 100 desktop).

## 7. Hosting

**Done 2 Dec 2026: moved from Vercel to the team VPS.**
- Push to `main` deploys (GitHub Actions → the server builds, swaps atomically, health-checks,
  rolls back on failure). Measured: zero failed requests during a deploy.
- Content changes rebuild the site through a local hook in seconds.
- Env values live only on the server. Details: `ira-admin/deploy/vps/README.md`.

### Moving again later (e.g. to IRA's own servers)

- **Admin**: `npm run build` produces `.next/standalone` (or use the `Dockerfile`). Run it behind
  TLS (Nginx or Caddy) on port 3000, with the same env vars. Replace Vercel Cron with a system
  cron calling `/api/cron/daily` (with `CRON_SECRET`).
- **Website**: any static host. Build with `npm run build` and serve `dist/`; `public/_headers`
  covers Netlify/Cloudflare-style headers. Point `REBUILD_WEBHOOK_URL` at the new CI's
  "build site" trigger.
- **CI/CD**: build and deploy the admin on push to `main`; build the website on push **and** on
  the webhook.
- **Data** can stay on Supabase and R2. To move them:
  - Database: `pg_dump` then `pg_restore` (keep the transaction-pooler style URL or a direct one).
  - Files: copy the buckets with `rclone` (any S3 store works, set `S3_FORCE_PATH_STYLE=true`
    for MinIO/RustFS).
- DNS: repoint `www`, `admin` and `@`. Update `CORS_ORIGINS`, `SITE_URL`, `PUBLIC_API_BASE`
  and the R2 CORS rule.

## 8. Ideas for later (not requested yet)

- Email or WhatsApp alerts for new applications and enquiries (declined for now).
- LinkedIn applications in the dashboard (not needed: LinkedIn "Apply" links go to the careers
  page).
- Separate logins with an audit trail (the brief asked for one shared login).
- A shared rate limiter (e.g. Upstash Redis). Today it is in-memory, per instance.
- Uptime monitoring on `/api/health` and the home page. Supabase point-in-time backups (paid
  plan).
- Higher-resolution project photography (most originals are ~800 px), and real quotes for
  the remaining testimonials.

## 9. Known limitations

- Word resumes can't be previewed in the browser (download to open). PDFs preview inline.
- Image uploads are capped at 4 MB after in-browser resizing; resumes at 5 MB.
- Status changes made in the old admin after the first export were not carried over (only new
  records were added).
- The admin's "updating" state needs `SITE_URL` to point at the live site (for `build.json`).

# Project handoff notes

Status and history of the rebuild, so work can continue on any machine or in a Claude cloud session.

## Brief (from the agency)
Rebuild irahospitality.co.in from scratch. The agency told the client the new site would be "4 to 5 times more beautiful", more UI/UX friendly and more responsive.
- **Keep:** the identity (colours, logo, brand feel) and the meaning of all content.
- **Elevate:** layout, type scale, spacing, imagery and motion.
- **Rules:** one idea per screen, premium and calm. Founders and client proof are highlights.
- **Required:** GSAP + ScrollTrigger + smooth scroll, reduced-motion support, mobile first, Lighthouse in the high 90s, accessibility, SEO, and working forms.
- **Content rules:** wording may be tightened, but names, titles, clients, quotes and contact details stay accurate. Never invent facts, clients, testimonials, numbers or awards.

## Status (12 Nov 2026)
- **Visual redesign (v2) done on branch `ccr-f3b7c7c5-v9n8zg`.** The first build looked too close to the old site (same black hero, dodecahedrons, button, rail label), so the agency asked for an original look: Apple-like clear white, glassmorphism, more GSAP scroll motion, same content and flow. See "Design direction" in `CLAUDE.md`.
- v2 verified: 80 pages build, 0 broken links, no console errors, no horizontal overflow at 390 px, reduced-motion shows everything. Lighthouse mobile (home): 97 / 97 / 100 / 100; the accessibility flag is only the scroll-scrubbed statement sampled mid-animation.
- **v2.1 polish (13 Nov 2026):** 3D hero fan that leans to the pointer, pinned statement scene, tilting glass tiles, 3D work reel with a counter, two-row velocity-reactive client marquee, gliding nav pill, header scroll progress, "View" pointer bubble on projects, letter-mask display lines, preloader counter, page fade transitions, fine grain on the background light. Lighthouse home: mobile 96 / 97 / 100 / 100, desktop 100 / 97 / 100 / 100 (accessibility flag is still only the scrubbed statement).
- **v2.2 (13 Nov 2026):** liquid-glass header (rim, travelling highlight, condenses on scroll, returns instantly on scroll up), faster first paint (shorter preloader and intro, hover prefetch on every link, 160 ms page fade), lighter smooth scroll (`lerp`), work cards dealt in on load, the work tile opens as it arrives, gallery images settle into frames, testimonial words come into focus on switch. Note: `npm run dev` optimises images on demand, so pages feel slow there; judge speed on `npm run build && npm run preview` or the deployed site. Lighthouse home: mobile 95 / 97 / 100 / 100, desktop 100 / 97 / 100 / 100.
- **v3 editorial pass (13 Nov 2026):** the agency felt the landing screen looked AI-generated (centred template, Inter only, gradient blobs). Changes: Instrument Serif italic as a second voice across all headlines, warmer paper palette, flat ink buttons, tighter radii, softer background light, left-aligned split section heads, editorial page heroes, and a rebuilt home hero (masthead with the studio's real coordinates from `site.geo`, staggered headline, hand-drawn stroke, captioned project cards that link to their projects). No copy was added beyond those coordinates and project names. Lighthouse home: mobile 94 / 97 / 100 / 100, desktop 99 / 97 / 100 / 100.
- **v3.1 hero (13 Nov 2026):** the agency wanted the first screen to have the immersive, animated feel of the old site's dark hero. The home hero is now a dark tile with canvas threads of gold light and a draggable, slowly turning 3D ring of 14 project cards (panorama seen from inside). Header glass is tinted (champagne on light, amber on dark). Primary buttons are orange again. Responsiveness swept on 11 page types at 320, 360, 390, 768, 1024, 1440, 1920 and 2560 px: no horizontal overflow, no script errors. Lighthouse home: mobile 93 / 97 / 100 / 100, desktop 99 / 97 / 100 / 100.
- v1 (below) is complete and on `main`. 80 static pages.
- Verified: 0 broken internal links (`node scripts/check-links.mjs`) and no console errors on any page type. Tested at 1280, 820 and 390 px with no horizontal overflow.
- Lighthouse on the production build:
  - Home, desktop: 100 / 100 / 100 / 100.
  - Mobile: performance 96–99, best practices and SEO 100 on every page tested. Accessibility is 100 everywhere except About, which scored 96 only because the audit sampled the scroll-scrubbed word reveal mid-animation.
- Forms were tested with a mocked `fetch` (validation, loading, success, error, multipart payload). No real submissions were sent to the client's backend.

## Decisions made (and why)
| Decision | Reason |
|---|---|
| Founder name is **"Siddarth"** | Confirmed by the user. The old site mixed "Siddharth" and "Siddarth". The image file is still `founder-siddharth.jpg` (file name only). |
| Only 2 testimonials (Oshin Mitra / Trident Hyderabad, Yash Huria / Iris Indore) | The other 3 on the old site were lorem ipsum with stock photos. Quotes are kept verbatim, with a verbatim pull-quote on top. |
| Client marquee = names from the portfolio and testimonials only | No logo wall existed. Hilton was left out (it only appeared in a fake testimonial). |
| Removed the empty "Popular Publications" block from home | The blog API returns 0 posts. |
| Feu shows an "imagery coming soon" panel | Its images 404 on the old server. |
| Logo kept as the original PNG (trimmed) | A potrace vectorisation was tried and rejected because it broke the thin hairline of the "R" and the HOSPITALITY lettering. |
| Careers "experience" section is required | Mirrors the old site's code, which the backend may expect. Open question for the client: freshers roles. |
| Both emails kept where they were | studio@ for contact and footer, info@ for Privacy and Terms (as on the old site). |
| v2: dodecahedron, hairlines, rail label, circular scroll badge and the orange-pill-with-black-disc button removed | They were the old site's signatures; the agency wants a look that is clearly not the old site. |
| v2: home hero shows a fan of five real project images plus a glass dock of the four services | Shows the work immediately; uses only existing assets and service names. |
| v2: hero chip reads "Headquartered in Hyderabad, India · Operating globally" | The client's own line (it also remains in the founders section). |
| v2: gold logo used everywhere (grey variant no longer used) | Gold reads well on the light canvas and on glass. |
| v2: pages that end with a CtaBand hide the footer's "Let's talk" tile | Avoids two large calls to action in a row. |
| Desktop gets an inline nav plus a "Let's talk" CTA in a floating glass bar; mobile opens a frosted full-screen menu | Clearer navigation. The menu keeps the old overlay's content (useful links, contact info). |
| "Back to top" is a small glass button (bottom-right) | The vertical page label from the old site was dropped in v2. |
| No invented copy | Section intros are either the client's own lines or neutral UI text. |

## Backend (27 Nov 2026): new IRA admin
The old Render/MongoDB backend is replaced by the **IRA admin** (repo `ira-admin`: Next.js + Postgres + S3-compatible storage). All data from the old admin (jobs, enquiries, ~4,500 applications with resumes) was migrated. The site now reads `PUBLIC_API_BASE` (no default) and the projects are managed in the admin (`src/data/projects.json` is the build snapshot). Details: "Forms, content and API" in `CLAUDE.md`, and `ira-admin/README.md`.

### Updates (27 Nov 2026, evening)
- **Careers:** roles are grouped by department, with filter chips, when departments are set in the admin (job editor → Department). Without departments the page stays one list. Jobs can have a closing date; closed jobs drop out of the API and the admin's daily job rebuilds the site.
- **Blog link:** the Blog link in the header, menu and footer shows only while at least one post is live (`src/data/blog-status.json`, written by `sync-content.mjs`). The admin triggers a rebuild when the first post goes live or the last one is removed. `/blogs/` itself always exists.
- **Project pages:** the Location fact is shown only when the project has one.
- **Section 6 (client fixes) done so far:** Facebook removed (footer, contact page, structured data); the floating header bar sits 0.5 rem (≈ 0.2 cm) lower, with `--header-h` raised to match so page content keeps its spacing.
- **Section 6 still waiting on the client:** where "chef" becomes "entrepreneur", the high-res logo and which logo container to remove, the WhatsApp number (for a floating button on desktop and mobile), the new address and phone number, the LinkedIn URL, and the exact studio email domain.

## Old backend facts (historical, found in the old site's JS bundle)
- API base: `https://ira-zkxr.onrender.com/api` (Render; can cold-start slowly, so forms use a 60 s timeout and a "server waking up" note).
- `POST /contacts`: JSON `{ name, email, phone, message, source }`, where `source` is `home_page` or `contact_page`.
- `POST /applications`: multipart `{ jobId, fullName, email, phone, education (JSON), experience (JSON), skills (JSON), resume (file, ≤ 5 MB, pdf/doc/docx) }`.
- `GET /jobs`: array of `{ _id, title, location, type, description, requirements[], isActive, postedAt }`. Synced into `src/data/jobs.json` on every build.
- `GET /blogs?page&limit&search&tag` returns `{ blogs: [], totalPages, total }`. Posts use `{ title, slug, image, description (plain text), createdAt, views }`. `GET /blogs/:slug?incrementView=true` returns one post.
- **CORS:** allows `https://www.irahospitality.co.in` and rejects localhost and other origins. Forms and the blog therefore show their error or empty states locally. That is expected, not a bug.

## Open items for the client (none block launch)
1. A vector or high-resolution logo.
2. Higher-resolution project photography (current originals are about 800 px wide).
3. Feu project images.
4. Real quotes for the other testimonials, if they exist.
5. Whether "experience" should be optional on job applications.
6. Optional: PIN code, opening hours and a LinkedIn page, for richer local SEO.
7. Add any staging domain to the backend's CORS allow-list if previews need working forms.

## How things were verified (repeatable)
- `npm run build && node scripts/check-links.mjs`
- `npx astro preview`, then `npx lighthouse@12.6.0 http://localhost:4321/ --preset=desktop` (and without `--preset` for mobile)
- Responsive checks: load the pages in same-origin iframes at 390 px and 820 px. The Chrome window in the original session could not be resized below about 1280 px.

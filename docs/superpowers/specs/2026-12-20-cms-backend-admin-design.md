# VOITH CMS: Express backend + admin panel (design)

Date: 2026-12-20 · Status: approved ("Edit what exists"; database changed to PostgreSQL in Docker)

## Intent

All of the VOITH site's content (text, images, lists, section order) is hardcoded in
`src/data/*.ts`, five MDX articles, and some JSX. The VOITH team should be able to change
everything that exists on the site from an admin panel, with images on Cloudinary, without a
developer.

## Goals

- Every text, image, link and list on every page is editable.
- Lists can be added to, removed from and reordered: sectors' companies and brands, milestones,
  story timeline, testimonials, people, future items, offices, stats, highlights, lineups, etc.
- Landing page: reorder its 10 sections, show/hide each, edit each one's content.
- Draft → preview → publish. The live site updates within seconds of publishing.
- Contact form submissions are stored and shown in an admin Inbox.
- Two roles: Admin (everything, incl. users) and Editor (content only).
- Nothing is retyped: an import script loads all current content.
- The site keeps working if the API is down (falls back to the bundled content).
- Polished admin UX: clear navigation, drag-and-drop, previews, toasts, unsaved-change guard.

## Non-goals

- Page builder (new pages or new kinds of sections).
- Editing the staff directory that comes from the internal employee system.
- Inline on-page editing, multi-language, deployment setup (later pass).

## Anti-goals

- The public pages must look the same after the switch.
- Editors can't break the layout: structured fields only, no raw HTML.
- No secrets in the browser; admin endpoints never public.

## Approaches

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | Express API + PostgreSQL, separate Vite/React admin app, Next.js site reads the API | Three apps to run, but clean separation, admin deploys independently | **Chosen** |
| B | Admin inside Next.js at `/admin`, Express only as API | One less app, but mixes admin auth/bundle into the public site | Rejected |
| C | Off-the-shelf headless CMS (Payload/Strapi) | Fast, but not the Express backend asked for; harder to fit existing shapes | Rejected |

## Architecture

```
/            Next.js site (existing)
/server      Express 5 + TypeScript + Drizzle ORM + PostgreSQL + Cloudinary
/admin       Vite + React + TypeScript + Mantine UI
```

### Schema-driven content

One registry in `server/src/content/` defines every content type as a list of fields:
`text, textarea, richtext (markdown), image, file, url, color, number, boolean, select,
list (of objects or strings), group`. The same definitions drive:

- the server: validation (zod) and defaults;
- the admin: `GET /api/admin/schemas` → one generic form renderer draws every editor.

All content lives in one PostgreSQL `entries` table: `type, parent_id, sort_order,
draft jsonb, published jsonb, published_at, dirty, version, updated_by, timestamps`. Other tables:
`users`, `media`, `inquiries`, `revisions` (a snapshot on every publish, restorable into the
draft). Schema and migrations via Drizzle.

**Singletons** (one entry each): `site` (company info, nav, footer, socials, values),
`home` (section order + visibility + every section's content), `page-industries`,
`page-impact` (incl. story timeline), `page-people` (founder, management, family teams, stats),
`page-future`, `page-contact`, `page-why`, `page-legal`, `footprint` (Nepal map brands + dots).

**Collections** (things with their own URL): `sector` (4), `company` (parent: sector),
`brand` (parent: company), `milestone` (with markdown body).

### Public API (used by the Next.js site)

- `GET /api/public/content` → the whole published site in one bundle, shaped like today's data
  exports (`site`, `home`, `pages`, assembled `sectorPages` tree, `milestones` with body,
  `footprint`). With `X-Preview-Token`, returns drafts instead.
- `POST /api/public/inquiries` → contact form (honeypot + rate limit; optional SMTP notify).

### Admin API

Auth (login / logout / me), schemas, entries (list, get, save draft, publish, discard,
create, duplicate, delete, reorder, revisions, restore), media (upload, list, update, delete),
inquiries (list, mark read, archive, delete), users (admin only). Publishing calls the site's
revalidate hook.

### Next.js site changes

- `src/lib/cms.ts`: `getContent()` fetches the bundle with a `cms` cache tag; on any failure it
  builds the same bundle from the existing `src/data` files.
- Components get content through props instead of importing `@/data/content`; derived helpers
  (hero groups, marquee, lookups) become pure functions of the content.
- Text currently written in JSX (headings, eyebrows, brand statement, CTA labels) and static
  image imports (founder photo, logo) become fields.
- `/api/revalidate` (secret) → `revalidateTag('cms')`; `/api/draft` (secret) enables Next
  draft mode for previews.
- Milestone bodies render from markdown (react-markdown + GFM) with the existing `.ms-prose`
  styles and link/image mapping; MDX files stay as the fallback.
- New pages `/why-choose-us` and `/legal` from their (already written) content.
- Contact form posts to the API; falls back to `mailto:` if the API is unreachable.
- `next.config` allows `res.cloudinary.com` images. Existing `/public` paths keep working.

### Admin UX

- Sign-in page → shell with sidebar (Dashboard, Landing page, Industries, Milestones, Impact,
  People, Future, Contact, Why choose us, Legal, Site settings, Media library, Inbox, Users),
  Ctrl+K search, user menu.
- Dashboard: drafts waiting to publish, unread inquiries, recent edits.
- Every editor: status badge (Published / Unpublished changes / Never published), Save draft
  (Ctrl+S), Preview, Publish, Discard, History; leave-page guard on unsaved changes.
- Landing: sortable section cards with on/off switches; click to edit a section.
- Industries: sector → company → brand tree, sortable, add / duplicate / delete with confirm.
- Image fields: preview, drag-and-drop upload to Cloudinary, pick from library, remove.
- List fields: collapsible cards with a title preview, drag to reorder, add / duplicate / remove.
- Rich text: WYSIWYG (Tiptap) stored as markdown. Colour fields: picker with brand swatches.

### Security

bcrypt passwords, JWT in an httpOnly SameSite cookie, CORS allowlist (admin origin), helmet,
rate limits on login and inquiries, zod validation on every write, role checks, upload type and
size limits (images, PDF, video).

### Local development

- PostgreSQL 17 runs in Docker (`docker-compose.yml` at the repo root, host port 5450 so it
  doesn't clash with the other local Postgres instances). Databases: `voith_cms` (dev) and
  `voith_cms_test` (tests, truncated between tests).
- No Cloudinary credentials → uploads saved to `server/uploads/` (dev only, flagged in admin).
- `server` scripts: `dev`, `build`, `start`, `test`, `seed` (imports `src/data` + MDX),
  `create-admin`.

## Builder's calls (left open)

Exact field grouping and labels per editor, visual styling of the admin, test granularity.

# VOITH CMS (Express backend + admin panel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every existing piece of the VOITH site's content editable from an admin panel, backed by an Express API, PostgreSQL (Docker) and Cloudinary.

**Architecture:** `/server` is an Express 5 API whose content types are declared once as field schemas; the same schemas validate writes and drive the admin's generic form renderer. `/admin` is a Vite + React + Mantine app. The Next.js site fetches one published content bundle (cache tag `cms`, revalidated on publish) and falls back to a bundle built from the existing `src/data` files.

**Tech Stack:** Node 24, Express 5, TypeScript 5.9, Drizzle ORM + pg (PostgreSQL 17 in Docker), zod 4, bcryptjs, jsonwebtoken, multer, cloudinary, helmet, express-rate-limit, nodemailer (optional), vitest + supertest · Vite, React 19, React Router, TanStack Query, Mantine (core, form, dropzone, notifications, modals, spotlight, tiptap), dnd-kit, tiptap-markdown · Next.js 15 (existing), react-markdown, remark-gfm.

**Spec:** `docs/superpowers/specs/2026-12-20-cms-backend-admin-design.md`

## Global Constraints

- Scope is "edit what exists": no new section types, no page builder.
- Public pages must render the same as today with seeded content (compare screenshots before/after).
- Ports: site `3000`, server `4100`, admin `5180`, Postgres `5450` (Docker; 4000 and 5432-5443 are used by other local projects).
- `DATABASE_URL=postgres://voith:voith@localhost:5450/voith_cms`, tests use `voith_cms_test`.
- Cookie name `voith_session` (httpOnly, SameSite=Lax, Secure in production), JWT 7-day expiry.
- Roles: `admin`, `editor`. Only `admin` manages users.
- Uploads: images ≤ 15 MB (`image/jpeg|png|webp|gif|svg+xml|avif`), PDF ≤ 25 MB, video ≤ 100 MB (`video/mp4|webm`).
- Cloudinary folder `voith`; resource_type `auto`.
- Slugs: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, unique among siblings.
- Site fetch timeout 3 s, then fallback bundle.
- Secrets only in `.env` files (already git-ignored by `.env*`); ship `.env.example` for each app.
- `src/lib/cms-fallback.ts`, `src/lib/cms-types.ts` and `src/data/**` must not use the `@/` alias (the server's seed and tests import them through tsx/vitest).
- No commits unless the user asks; checkpoints are "full test suite green".

## Review Focus

1. **API down or slow while the site builds or serves** → pages render from the fallback bundle, no crash, no 3 s+ hang per request. Test in Task 9.
2. **Two people editing the same entry** → second save gets 409 "changed by someone else" instead of silently overwriting. Test in Task 5.
3. **Bad slug edits** (duplicate among siblings, uppercase/spaces) → 409 / 400 with a clear message; slug change on a published item shows a warning in the admin. Tests in Task 5 and Task 14.
4. **Wrong or oversized uploads, deleting media still in use** → 413/415 with clear messages; delete reports where the file is used and requires `?force=1`. Tests in Task 6.
5. **Session expires mid-edit** → form state is kept, a re-login modal appears, the save retries after login. Test in Task 12.

---

## File Structure

```
server/
  package.json  tsconfig.json  vitest.config.ts  .env.example
  src/index.ts                 boot: connectDb → createApp().listen
  src/app.ts                   createApp(): Express (no listen; used by tests)
  src/config.ts                env → typed `config`
  src/db/client.ts             db (drizzle), pool, closeDb()
  src/db/schema.ts             tables: users, entries, revisions, media, inquiries
  drizzle/                     generated SQL migrations
  src/content/fields.ts        Field union + builders `f.*`
  src/content/validate.ts      buildSchema(fields) → zod, compact(value)
  src/content/types/*.ts       one file per content type group
  src/content/registry.ts      contentTypes, getType()
  src/middleware/{auth,error}.ts
  src/routes/{auth,schemas,entries,media,inquiries,users,dashboard,public,preview}.ts
  src/services/{bundle,revalidate,storage,mailer,usage}.ts
  scripts/seed.ts  scripts/create-admin.ts      (run with tsx, outside tsc build)
  test/helpers.ts  test/*.test.ts
admin/
  package.json  vite.config.ts  tsconfig.json  index.html  .env.example
  src/main.tsx  src/App.tsx  src/theme.ts
  src/api/{client,hooks,types}.ts
  src/auth/{AuthProvider,LoginPage,ReloginModal}.tsx
  src/layout/{AppShell,Sidebar,CommandPalette}.tsx
  src/form/{FormRenderer,useEntryEditor,EditorHeader,RevisionsDrawer}.tsx
  src/form/fields/*.tsx
  src/media/{MediaPicker,MediaPage}.tsx
  src/pages/{Dashboard,SingletonEditor,EntryEditor,LandingSections,Industries,Milestones,Inbox,Users}Page.tsx
src/ (Next site)
  lib/cms-types.ts  lib/cms-fallback.ts  lib/cms.ts  lib/preview-token.ts
  app/api/revalidate/route.ts  app/api/draft/route.ts
  app/(site)/why-choose-us/page.tsx  app/(site)/legal/page.tsx
  components/Markdown.tsx  + prop changes across components/ and app/(site)/
```

---

### Task 1: Server scaffold, config, database

**Files:** Create root `docker-compose.yml` (postgres:17, `5450:5432`, volume, healthcheck, init script creating `voith_cms_test`), `server/package.json`, `server/tsconfig.json`, `server/drizzle.config.ts`, `server/vitest.config.ts`, `server/.env.example`, `server/src/{index,app,config}.ts`, `server/src/db/{client,schema}.ts`, `server/src/middleware/error.ts`, `server/test/helpers.ts`, `server/test/health.test.ts`. Modify root `tsconfig.json` (`exclude`: add `server`, `admin`), root `.gitignore` (add `server/uploads`, `server/dist`, `admin/dist`).

**Interfaces:**
- Produces: `createApp(): express.Express`; `db` (drizzle over a `pg` Pool), `closeDb(): Promise<void>`, `migrate()` (runs `drizzle/` migrations on boot); `config` with `port, databaseUrl, jwtSecret, adminOrigin, siteUrl, publicUrl, revalidateSecret, previewToken, previewSecret, cloudinary?: {cloudName, apiKey, apiSecret, folder}, smtp?, nodeEnv`.
- Test helper: `setupTestApp(): { app, request: supertest.Agent }` (test DB migrated once, all tables truncated before each test; vitest `fileParallelism: false`), `loginAs(role: 'admin'|'editor'): Promise<supertest.Agent>`.

- [ ] **Step 1:** Write `health.test.ts`: `GET /api/health` → 200 `{ ok: true, db: 'up' }`; unknown route → 404 `{ error: 'Not found' }`.
- [ ] **Step 2:** Run `npm test` in `server/` → FAIL (app missing).
- [ ] **Step 3:** Implement. Tables per the spec (`entries.draft/published` are `jsonb`; index on `(type, parent_id, sort_order)`). `createApp` wires `helmet`, `express.json({limit:'2mb'})`, `cookie-parser`, CORS for `config.adminOrigin` (credentials) on `/api/auth` and `/api/admin`, CORS for `config.siteUrl` on `/api/public`, static `/uploads` when Cloudinary is unset, JSON error handler (zod error → 400 with `issues`).
- [ ] **Step 4:** `npm test` → PASS. `npm run dev` → `curl localhost:4000/api/health` returns ok.

### Task 2: Field schema engine

**Files:** Create `server/src/content/fields.ts`, `server/src/content/validate.ts`, `server/test/validate.test.ts`.

**Interfaces:**
- Produces:
```ts
type Base = { name: string; label: string; help?: string; required?: boolean; width?: 'full'|'half' };
type Field = Base & (
  | { type: 'text'|'textarea'|'url'|'color'|'richtext'|'image'|'file'; maxLength?: number; placeholder?: string }
  | { type: 'number' } | { type: 'boolean' }
  | { type: 'select'; options: { value: string; label: string }[] }
  | { type: 'list'; of: Field[] | 'string'; itemLabel?: string; min?: number; max?: number }
  | { type: 'group'; fields: Field[]; collapsible?: boolean });
type ContentType = { name: string; label: string; kind: 'singleton'|'collection'; parent?: string;
  group: string; icon: string; titleField?: string; previewPath?: (data: any, parents: any[]) => string; fields: Field[] };
const f: { text(name,label,opts?), textarea(...), richtext(...), image(...), file(...), url(...), color(...),
  number(...), boolean(...), select(name,label,options,opts?), list(name,label,of,opts?), group(name,label,fields,opts?) };
function buildSchema(fields: Field[]): z.ZodObject<any>;   // non-required fields optional
function compact<T>(value: T): T;                            // drops undefined, '', [], {} recursively
function emptyValue(fields: Field[]): Record<string, unknown>; // '' / false / [] / nested
function serializeType(t: ContentType): object;             // JSON-safe (drops previewPath)
```
- [ ] **Step 1:** Tests: required text missing → error at path `['title']`; `list of 'string'` rejects numbers; nested `list` of `group` validates item paths (`['stats',1,'value']`); `url` accepts `/relative` and `https://…`, rejects `javascript:`; `color` accepts `#C41A1A`, rejects `red;`; `compact({a:'',b:[],c:{d:undefined},e:0,f:false})` → `{e:0,f:false}`; `emptyValue` of a group with a list → `{ group: { items: [] } }`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.

### Task 3: Content types and the shared bundle shape

**Files:** Create `src/lib/cms-types.ts`, `src/lib/cms-fallback.ts`, `server/src/content/types/{site,home,pages,industries,milestones,footprint}.ts`, `server/src/content/registry.ts`, `server/test/registry.test.ts`.

**Interfaces:**
- Produces (site side, `src/lib/cms-types.ts`): `ContentBundle = { site: SiteContent; home: HomeContent; pages: { industries; impact; people; future; contact; why; legal }; sectors: SectorPage[]; milestones: MilestoneWithBody[]; footprint: FootprintContent }`. `SectorPage`/`SectorBrand`/`ChildBrand` keep today's shapes from `src/data/industries/types.ts` (re-export them). `MilestoneWithBody = Milestone & { body: string }`.
- `HomeContent = { sections: { key: HomeSectionKey; enabled: boolean }[]; hero; brandStatement; founder; philosophy; businesses; global; milestones; history; future; testimonials }`, `HomeSectionKey = 'hero'|'brandStatement'|'founder'|'philosophy'|'businesses'|'global'|'milestones'|'history'|'future'|'testimonials'` (order of today's `app/(site)/page.tsx`).
- Every literal string and static image import in the 10 home components, `Nav`, `Footer`, `PageShell` and the page views becomes a field on the matching section/page (e.g. hero: `eyebrow`, `titleAccent`, `title`, `badgeLabel`, `lead`, `ctaLabel`, `ctaHref`, `panelHeading`, `contactTitle`, `contactSub`, `marqueeLabel`; brandStatement: `logo`, `accent`, `body`; founder: `eyebrow`, `photo`, plus today's `founderSpotlight`).
- `SiteContent` = `companyFullName, companyTagline, foundedYear, logo, navLogo, metaDescription, navLinks, industryDropdown, footerColumns, footerSocial, footerContact, values, globalFeatures`.
- `buildFallbackBundle(): ContentBundle` (pure, from `src/data`; milestone `body: ''`).
- Registry (server): singletons `site, home, page-industries, page-impact, page-people, page-future, page-contact, page-why, page-legal, footprint`; collections `sector` (no create/delete in UI: fixed 4), `company` (parent `sector`), `brand` (parent `company`), `milestone`. Groups for the sidebar: `Pages`, `Industries`, `Stories`, `Settings`.
- `getType(name: string): ContentType` (throws 404-able `UnknownTypeError`).

- [ ] **Step 1:** Test `registry.test.ts`: for each singleton, `buildSchema(type.fields).parse(fallbackPart)` succeeds (import `buildFallbackBundle` from `../../src/lib/cms-fallback`); every sector, company (children removed), brand and milestone validates; `home.sections` lists all 10 keys once.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement types, fallback builder and registry. **Step 4:** Run → PASS.

### Task 4: Auth and users

**Files:** Create `server/src/middleware/auth.ts`, `server/src/routes/{auth,users}.ts`, `server/scripts/create-admin.ts`, `server/test/auth.test.ts`.

**Interfaces:**
- Produces: `requireAuth` (sets `req.user: { id, email, name, role }`), `requireRole('admin')`. Routes: `POST /api/auth/login {email,password}` → `{user}` + cookie; `POST /api/auth/logout`; `GET /api/auth/me`; `GET|POST /api/admin/users`, `PATCH|DELETE /api/admin/users/:id` (admin only; can't delete or demote yourself; can't remove the last admin).
- `npm run create-admin -- --email <e> --name <n> --password <p>`.

- [ ] **Step 1:** Tests: wrong password → 401 `{error:'Invalid email or password'}` (same message for unknown email); success sets `voith_session` httpOnly cookie; `/me` without cookie → 401; editor → 403 on `/api/admin/users`; deleting the last admin → 400; 11th login attempt within 15 min from one IP → 429; password < 10 chars → 400.
- [ ] **Step 2–4:** FAIL → implement (bcryptjs cost 12, emails lower-cased) → PASS.

### Task 5: Entries API (drafts, publish, revisions, reorder)

**Files:** Create `server/src/routes/{entries,schemas,dashboard}.ts`, `server/src/services/revalidate.ts`, `server/test/entries.test.ts`.

**Interfaces:**
- Entry row: `{ id uuid, type, parentId: uuid|null, sortOrder: number, draft: object, published: object|null, publishedAt, dirty: boolean, updatedBy, version: number, timestamps }`. Status for the UI: `published===null → 'draft'`, `dirty → 'changed'`, else `'published'`.
- Routes (all `requireAuth`): `GET /api/admin/schemas` → `{ types }`; `GET /api/admin/singletons/:type` (creates from `emptyValue` if missing); `GET /api/admin/entries?type=&parent=` → summaries `{ id, type, parent, order, title, slug, status, updatedAt }` sorted by order; `GET /api/admin/entries/:id` → `{ entry, parents: {id,type,title}[] }`; `POST /api/admin/entries {type,parent?,data}`; `PUT /api/admin/entries/:id {data, version}` (validates, `version` mismatch → 409 `{error:'This entry was changed by someone else', updatedBy}`); `POST /:id/publish`; `POST /:id/discard`; `POST /:id/duplicate` (slug `-copy`, unpublished, children copied); `DELETE /:id` (cascades children and their revisions); `POST /api/admin/entries/reorder {ids}`; `GET /:id/revisions`; `POST /:id/revisions/:revId/restore` (into draft); `GET /api/admin/dashboard` → `{ changed: Summary[], unreadInquiries: number, recent: Summary[] }`.
- `notifySite(): Promise<void>` → `POST {siteUrl}/api/revalidate` with header `x-revalidate-secret`; failures logged, never thrown. Called after publish, delete of a published entry, reorder, restore-is-not-live (no call).

- [ ] **Step 1:** Tests: save invalid data → 400 with `issues`; save sets `dirty`, publish copies draft→published, clears `dirty`, writes a Revision, calls `notifySite` (mock); discard restores; stale `version` → 409; duplicate sibling slug → 409 `{error:'Slug already used', field:'slug'}`; bad slug → 400; creating a `sector` → 400 (fixed); delete company removes its brands; reorder sets `order` 0..n; restore puts a revision into draft and marks `dirty`.
- [ ] **Step 2–4:** FAIL → implement → PASS.

### Task 6: Media library and storage

**Files:** Create `server/src/services/{storage,usage}.ts`, `server/src/routes/media.ts`, `server/test/media.test.ts`.

**Interfaces:**
- `StorageAdapter = { kind: 'cloudinary'|'local'; upload(buf: Buffer, opts: {filename, mimetype}): Promise<{url, publicId, width?, height?, bytes, format, resourceType}>; remove(publicId: string, resourceType: string): Promise<void> }`; `getStorage(): StorageAdapter` (Cloudinary via `upload_stream` when configured, else local disk under `server/uploads`, URL `${publicUrl}/uploads/<file>`).
- `findUsages(url: string): Promise<{ id, type, title }[]>` (SQL: `draft::text LIKE` / `published::text LIKE` with the URL escaped).
- Routes: `POST /api/admin/media` (multipart `file`) → `{media}`; `GET /api/admin/media?q=&kind=image|video|file&page=` → `{items,total}`; `PATCH /:id {name, alt}`; `DELETE /:id` → 409 `{error, usages}` when used unless `?force=1`; `GET /api/admin/storage` → `{kind}`.

- [ ] **Step 1:** Tests (local adapter): PNG upload → 201 with width/height; 16 MB image → 413; `.exe` / `application/x-msdownload` → 415; list filters by `q`; delete of a URL used in an entry → 409 with usages; `?force=1` → 204 and file removed.
- [ ] **Step 2–4:** FAIL → implement (multer memory storage, per-kind size check, `image-size` for local dimensions) → PASS.

### Task 7: Public bundle, preview links, inquiries

**Files:** Create `server/src/services/{bundle,mailer}.ts`, `server/src/routes/{public,inquiries,preview}.ts`, `server/test/public.test.ts`.

**Interfaces:**
- `buildBundle(mode: 'published'|'draft'): Promise<ContentBundle-shaped object>`: singletons by type; sectors ordered with `brands` (companies) and their `children` (brands) nested; milestones ordered; everything passed through `compact`. Missing published singleton → omitted key (site fills from fallback per key).
- `GET /api/public/content` (published; `X-Preview-Token === config.previewToken` → draft; wrong token → 401). `Cache-Control: no-store`.
- `POST /api/public/inquiries {firstName,lastName,contact,topic?,message,website}` (`website` = honeypot: if filled → 200 and nothing stored); 5/min/IP limit → 429; optional email via SMTP.
- Admin: `GET /api/admin/inquiries?status=new|read|archived`, `PATCH /:id {status}`, `DELETE /:id`.
- `GET /api/admin/preview-url?path=/x` → `{ url: `${siteUrl}/api/draft?path=/x&exp=<unix+600>&sig=<hmac-sha256(previewSecret, path+'.'+exp)>` }`.

- [ ] **Step 1:** Tests: published bundle hides unpublished draft changes; preview token shows them; nested order respected; honeypot → nothing stored; 6th inquiry in a minute → 429; preview URL sig verifies with the same HMAC.
- [ ] **Step 2–4:** FAIL → implement → PASS.

### Task 8: Seed from the current site

**Files:** Create `server/scripts/seed.ts`, `server/test/seed.test.ts`.

**Interfaces:**
- `seedFromFallback({ force }: { force: boolean }): Promise<{ created: number }>` (exported from `scripts/seed.ts`; CLI `npm run seed [-- --force]`). Refuses if entries exist and not `force`. Bodies read from `src/content/milestones/<slug>.mdx`. Entries are created published (`published = draft`, `dirty=false`). Creates a dev admin from `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` when no users exist.

- [ ] **Step 1:** Test: after `seedFromFallback`, `compact(await buildBundle('published'))` deep-equals `compact({ ...buildFallbackBundle(), milestones: withBodiesFromMdx })`; second run without force throws `Content already exists`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Checkpoint:** full server suite green; run `npm run seed` against the dev DB.

### Task 9: Site data layer (fetch, fallback, revalidate, draft)

**Files:** Create `src/lib/cms.ts`, `src/lib/preview-token.ts`, `src/app/api/revalidate/route.ts`, `src/app/api/draft/route.ts`, `src/lib/cms.test.ts` (vitest, root dev dependency), `.env.example` additions. Modify `next.config.ts` (`images.remotePatterns` for `res.cloudinary.com`), root `package.json` (`test` script).

**Interfaces:**
- `getContent(): Promise<ContentBundle>` (React `cache`): draft mode → `no-store` + `X-Preview-Token`; else `next: { tags: ['cms'], revalidate: 3600 }`. 3 s `AbortSignal.timeout`. Any error or missing key → fallback value for that key.
- Pure helpers moved from `src/data` into `src/lib/content-helpers.ts`, each taking content: `heroGroups(sectors)`, `allSectorMarquee(sectors)`, `sectorMarquee(sectors, slug)`, `findSector(sectors, slug)`, `findCompany(...)`, `findBrand(...)`, `yearsSince(foundedYear)`.
- `verifyPreview(path, exp, sig): boolean` (constant-time compare, rejects expired).
- `POST /api/revalidate` (header secret) → `revalidateTag('cms')` → `{revalidated:true}`; wrong secret → 401. `GET /api/draft?path&exp&sig` → `(await draftMode()).enable()` → redirect to `path` (must start with `/`).
- Env: `CMS_API_URL`, `CMS_PREVIEW_TOKEN`, `REVALIDATE_SECRET`, `PREVIEW_SECRET`, `NEXT_PUBLIC_CMS_API_URL`.

- [ ] **Step 1:** Tests: fetch rejects → returns fallback; fetch never resolves → returns fallback within ~3 s (fake timers); bundle missing `home` → fallback `home`, API `site` kept; `verifyPreview` rejects bad sig, expired `exp`, path `//evil.com`.
- [ ] **Step 2–4:** FAIL → implement → PASS.

### Task 10: Site home + shell read from content

**Files:** Modify `src/app/(site)/page.tsx`, `src/app/(site)/layout.tsx`, `src/app/layout.tsx` (metadata from content via `generateMetadata`), `src/components/{SiteShell,Nav,Footer,Hero,BrandStatement,Features,Philosophy,Businesses,Global,Milestones,History,InteractiveTimeline,FutureSection,Testimonials}.tsx`.

**Interfaces:** Consumes `getContent()`, `HomeContent`, helpers from Task 9. Each section component takes its section object (plus `sectors`/`site` where needed) as props; no component imports `@/data/content` anymore. `page.tsx` renders `home.sections.filter(s => s.enabled)` in order via a `key → component` map.

- [ ] **Step 1:** Before editing, screenshot `/` at 1440 and 390 widths (Browser pane) as the baseline.
- [ ] **Step 2:** Refactor. Round timeline tick coordinates to 3 decimals while there (fixes the hydration warning).
- [ ] **Step 3:** `npx tsc --noEmit` clean; with the server stopped, `/` matches the baseline (fallback); with the seeded server running, `/` matches too; toggling a section off and publishing hides it within seconds.

### Task 11: Site inner pages, milestones, new pages, contact form

**Files:** Modify `src/app/(site)/{industries,impact,people,future,contact}/page.tsx`, `src/app/(site)/industries/[slug]/**/page.tsx`, `src/app/(site)/milestones/[slug]/page.tsx`, `src/app/sitemap.ts`, `src/components/pages/*.tsx`, `src/components/{ImpactTimeline,NepalFootprintMap,NepalDialog,WorldMap}.tsx`, `src/components/pages/ContactForm.tsx`. Create `src/components/Markdown.tsx`, `src/app/(site)/why-choose-us/page.tsx`, `src/app/(site)/legal/page.tsx`.

**Interfaces:** Consumes Task 9. `generateStaticParams` read from `getContent()`; `dynamicParams` stays true so new slugs render. `Markdown({ source }: { source: string })` uses react-markdown + remark-gfm with the link/img mapping from `mdx-components.tsx`; milestone page uses it when `body` is non-empty, else the MDX file. ContactForm POSTs to `${NEXT_PUBLIC_CMS_API_URL}/api/public/inquiries` with a hidden `website` field; on network error falls back to today's `mailto:` behaviour; shows a sending state and errors inline.

- [ ] **Step 1:** Baseline screenshots of `/industries`, one sector, one company, one brand, `/impact`, `/people`, `/future`, `/contact`, one milestone.
- [ ] **Step 2:** Refactor and add pages (reuse `PageShell` and existing CSS classes).
- [ ] **Step 3:** `npx tsc --noEmit` clean; pages match baselines (seeded and fallback); a contact submission appears in `GET /api/admin/inquiries`; `next build` succeeds with the API stopped.

### Task 12: Admin scaffold, auth, shell

**Files:** Create `admin/*` base files, `admin/src/{main,App,theme}.tsx`, `admin/src/api/{client,hooks,types}.ts`, `admin/src/auth/{AuthProvider,LoginPage,ReloginModal}.tsx`, `admin/src/layout/{AppShell,Sidebar,CommandPalette}.tsx`, `admin/src/api/client.test.ts`.

**Interfaces:**
- `api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T>` (credentials include, base `VITE_API_URL`); throws `ApiError { status, message, body }`; on 401 (except `/api/auth/*`) awaits `onUnauthorized()` (opens `ReloginModal`, resolves after successful login) and retries once.
- Hooks: `useSchemas()`, `useMe()`, `useEntry(id)`, `useSingleton(type)`, `useEntries(type, parent?)`, mutations for save/publish/discard/duplicate/delete/reorder.
- Sidebar built from schema `group`s plus fixed items (Dashboard, Landing page, Industries, Media library, Inbox, Users[admin]). Ctrl+K palette searches every entry title.
- Theme: VOITH red `#C41A1A` primary, IBM Plex Sans, light mode default with dark toggle.

- [ ] **Step 1:** Test `client.test.ts`: a 401 on `/api/admin/x` calls `onUnauthorized` once then retries and returns the second response; a 401 on `/api/auth/login` does not.
- [ ] **Step 2–4:** FAIL → implement → PASS. Drive it: log in with the seeded dev admin, see the sidebar.

### Task 13: Form engine and field editors

**Files:** Create `admin/src/form/FormRenderer.tsx`, `admin/src/form/fields/{TextField,TextareaField,RichTextField,ImageField,FileField,UrlField,ColorField,NumberField,BooleanField,SelectField,ListField,GroupField}.tsx`, `admin/src/media/MediaPicker.tsx`, `admin/src/form/FormRenderer.test.tsx`.

**Interfaces:**
- `FormRenderer({ fields, value, onChange, errors }: { fields: Field[]; value: object; onChange(next: object): void; errors?: Record<string,string> /* 'stats.1.value' → msg */ })`.
- ListField: collapsible cards titled by `itemLabel` field (fallback "Item n"), dnd-kit drag handle, add / duplicate / remove (undo toast), min/max respected.
- ImageField: preview (thumbnail with Cloudinary `w_400` transform when the URL is Cloudinary), dropzone upload with progress, "Choose from library" (MediaPicker modal), remove; FileField same for PDF/video.
- RichTextField: Mantine Tiptap ↔ markdown via tiptap-markdown (headings 2–3, bold, italic, lists, quote, link, image from library).
- ColorField: Mantine ColorInput with brand swatches `#C41A1A #1D6DB5 #B45309 #6B21A8 #111111`.

- [ ] **Step 1:** Tests: renders a field per schema entry; adding a list item appends `emptyValue`; moving item 2 above item 1 reorders `value`; error at `stats.1.value` shows under that input.
- [ ] **Step 2–4:** FAIL → implement → PASS.

### Task 14: Editor screens (singletons, landing, industries, milestones)

**Files:** Create `admin/src/form/{useEntryEditor,EditorHeader,RevisionsDrawer}.tsx`, `admin/src/pages/{SingletonEditor,EntryEditor,LandingSections,Industries,Milestones}Page.tsx`, `admin/src/form/useEntryEditor.test.tsx`.

**Interfaces:**
- `useEntryEditor(entry) → { value, setValue, dirty, save(), publish(), discard(), saving, errors }`: tracks dirty against last saved; Ctrl/Cmd+S saves; router blocker + `beforeunload` when dirty; server 400 `issues` → `errors`; 409 version conflict → modal "Reload / Keep mine (save anyway)"; local draft backup in `localStorage` keyed by entry id, offered on reopen.
- `EditorHeader`: breadcrumb, title, status badge (Published / Unpublished changes / Not published yet), buttons Save draft, Preview (opens `/api/admin/preview-url` result in a new tab), Publish (confirm), more menu: Discard changes, History (RevisionsDrawer), Duplicate, Delete (type-to-confirm for items with children).
- Landing page: sortable list of the 10 home sections with on/off switches (saved into `home.sections`), each card opens that section's fields in the same editor (one `home` entry, one header).
- Industries: left tree (4 sectors → companies → brands, sortable within a level, "+ Add company / brand"), right pane = entry editor; editing `slug` on a published item shows "The old link will stop working" warning.
- Milestones: card list with image, date, status; sortable; "+ New milestone".

- [ ] **Step 1:** Tests: editing marks dirty, save clears it; 400 issues map to `errors`; 409 opens the conflict modal.
- [ ] **Step 2–4:** FAIL → implement → PASS. Drive it: change hero title, save, preview shows draft, publish, live `/` shows it.

### Task 15: Media library, inbox, users, dashboard

**Files:** Create `admin/src/media/MediaPage.tsx`, `admin/src/pages/{Dashboard,Inbox,Users}Page.tsx`.

**Interfaces:** Consumes Tasks 6, 7, 4, 5 routes.
- Media: grid with search and type filter, multi-file drop upload, details drawer (copy URL, rename, alt, usages), delete shows usages and requires confirm (`?force=1`); banner when storage kind is `local`.
- Inbox: list with New/Read/Archived tabs and unread count in the sidebar; message panel with reply-by-email link, mark read, archive, delete.
- Users (admin): table, invite (name, email, role, temp password), change role, reset password, delete with confirm.
- Dashboard: "Unpublished changes" list with Publish buttons, unread inquiries, recent edits, quick links to Landing page and Industries.

- [ ] **Step 1:** Drive each screen in the Browser pane against the seeded server; upload, rename, delete-in-use flow, inquiry from the site's contact form shows up, user invite + login as editor (no Users item).

### Task 16: End-to-end verification and docs

**Files:** Modify `README.md` (how to run all three apps, env vars, seeding, Cloudinary/MongoDB setup). Create root `package.json` script `dev:all` (concurrently: site, server, admin).

- [ ] **Step 1:** Fresh clone simulation: `docker compose down -v && docker compose up -d`, `npm run seed`, start all three, log in, edit something on every page type, publish, confirm the live site updates; stop the server and confirm the site still renders.
- [ ] **Step 2:** `server: npm test`, `admin: npm test && npm run build`, root: `npm test && npx tsc --noEmit && npm run build` all green.
- [ ] **Step 3:** Whole-branch review (superpowers:requesting-code-review).

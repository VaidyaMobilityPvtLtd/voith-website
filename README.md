# VOITH — Next.js Site

Server-rendered marketing site for VOITH (Vaidya's Organization of Industries & Trading Houses), built with Next.js 15 (App Router), TypeScript, and Tailwind CSS v4.

## Stack

- **Next.js 15** — App Router, server components by default (SSR)
- **React 19**
- **TypeScript** — strict mode
- **Tailwind CSS v4** — design tokens via `@theme` in `globals.css`
- **IBM Plex Sans** — loaded via `next/font/google`

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Content management (CMS)

Every text, image and list on the site can be edited in the **admin panel**, without touching code.

| Part | Folder | Address (local) |
| --- | --- | --- |
| Website (Next.js) | `/` | http://localhost:3000 |
| Content API (Express + PostgreSQL) | `server/` | http://localhost:4100 |
| Admin panel (React + Mantine) | `admin/` | http://localhost:5180 |

The website reads all its content from the API in one request (`GET /api/public/content`).
If the API can't be reached, it uses the content bundled in `src/data`, so the site never goes down
because of the CMS.

### First-time setup

Needs Node.js 20+ and Docker Desktop.

```bash
npm install
cp server/.env.example server/.env    # then set JWT_SECRET and SEED_ADMIN_PASSWORD
cp admin/.env.example admin/.env
npm run db:up                         # PostgreSQL in Docker, port 5450
npm run setup:cms                     # installs server + admin, creates tables, imports the current site content
```

The import copies everything the site shows today (pages, sections, sectors, companies, brands,
milestone articles) into the database, and creates the first admin from `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` in `server/.env`. Run `npm run seed --prefix server -- --force` to reset the
content to the site's bundled content again (people, files and messages are kept).

For local development the site's connection settings live in `.env.development.local`
(git-ignored); the values must match `server/.env`:

```
CMS_API_URL=http://localhost:4100
NEXT_PUBLIC_CMS_API_URL=http://localhost:4100
CMS_PREVIEW_TOKEN=…        # = PREVIEW_TOKEN in server/.env
REVALIDATE_SECRET=…        # = REVALIDATE_SECRET in server/.env
PREVIEW_SECRET=…           # = PREVIEW_SECRET in server/.env
```

### Every day

```bash
npm run db:up      # if Docker isn't already running it
npm run dev:all    # website + API + admin together; Ctrl+C stops all three
```

### How editing works

- **Draft → Publish.** Saving keeps a draft that only editors see. **Preview** opens the real site
  with the draft. **Publish** puts it live; the site refreshes within seconds.
- **History.** Every publish is kept (last 30 per item). Open History to compare or restore one.
- **Landing page.** Drag sections into any order and switch any of them off.
- **Images and files** go to Cloudinary when `CLOUDINARY_*` is set in `server/.env`; otherwise they
  are stored in `server/uploads` (fine for testing, not for production).
  SVG uploads need Cloudinary. Image fields accept library files or paths on the site, not
  images hosted on other websites (the site's image optimizer can't load those).
- **Inbox.** Contact-form messages are stored and shown in the admin; set `SMTP_*` and
  `NOTIFY_EMAIL` in `server/.env` to also get an email for each one.
- **People.** Admins manage users; editors can edit and publish content.
- Two people editing the same item at once get a warning instead of overwriting each other.

### Tests

```bash
npm test                       # website (content loading and fallback)
npm test --prefix server       # API, against the voith_cms_test database in Docker
npm test --prefix admin        # admin helpers
```

## Scripts

| Script          | What it does                  |
| --------------- | ----------------------------- |
| `npm run dev`   | Start dev server (Turbopack)  |
| `npm run build` | Production build              |
| `npm run start` | Run the built app             |
| `npm run lint`  | Run Next.js lint              |
| `npm run dev:all` | Website + CMS API + admin together |
| `npm run db:up` / `db:down` | Start / stop PostgreSQL in Docker |
| `npm run setup:cms` | Install the API and admin, create tables, import content |

## Project structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout, font, metadata
│   ├── page.tsx            # Home (composes all sections)
│   └── globals.css         # Tailwind v4 import + design tokens + preserved styles
├── components/
│   ├── Topbar.tsx          # Top sector strip
│   ├── Nav.tsx             # Sticky nav
│   ├── Hero.tsx            # Hero + dark right panel
│   ├── Features.tsx        # Three-up stats strip
│   ├── Businesses.tsx      # Business-line cards
│   ├── Global.tsx          # Global partnerships section
│   ├── WorldMap.tsx        # 'use client' — canvas dot map
│   ├── Milestones.tsx      # Split dark/light milestones
│   ├── History.tsx         # Era-grouped timeline
│   ├── Philosophy.tsx      # Mission / Vision / Values
│   ├── Family.tsx          # Leadership cards
│   ├── Future.tsx          # Future endeavours
│   ├── Testimonials.tsx    # Quote grid
│   ├── Footer.tsx          # Footer
│   └── Reveal.tsx          # 'use client' — IntersectionObserver wrapper
└── data/
    └── content.ts          # All static content (typed)
```

## Architecture notes

- **Server-rendered by default.** Only `Reveal` and `WorldMap` are client components — everything else streams as HTML.
- **`Reveal`** is a generic wrapper that adds the `.rev` class and toggles `.in` once the element enters the viewport. Pass `delay={1..4}` to stagger.
- **`WorldMap`** lazy-loads `topojson-client` from unpkg and the world atlas data on mount; the dot pattern is sampled from an offscreen canvas. Falls back to a message if the network request fails.
- **Tailwind v4** is wired through `@tailwindcss/postcss`. Design tokens (colors, fonts) live in `@theme {}` inside `globals.css`, so you can use them as Tailwind utilities (e.g. `bg-red`, `text-muted`) for any new markup.
- Existing class-based styles are preserved in `globals.css` for pixel-perfect parity with the original HTML. Refactor incrementally to Tailwind utilities as you wish.
- Static content is extracted to `src/data/content.ts` so section components stay presentational and content edits don't require touching JSX.

## Mojibake fixed

The source HTML had broken UTF-8 (`â` instead of em-dashes, `Â·` instead of middle dots, etc.). All such characters have been normalized to proper Unicode in this conversion.

# Personal Website — Agent Guide

Production port of a Claude Design handoff. Next.js 15 (App Router) on Vercel, pulling live data from GitHub and embedding Spotify.

> **Before any design decision** (new color, spacing, typography, component pattern, motion), consult [DESIGN.md](./DESIGN.md). It's the single source of truth for visual tokens and UI patterns. If a need arises that isn't covered, extend DESIGN.md in the same PR.

## Stack
- **Next.js 15** App Router, **React 19**, **TypeScript** (strict)
- **Tailwind CSS v4** with design tokens in `app/globals.css` as CSS variables
- **shadcn/ui** component primitives live in `components/ui/` — add via `bunx shadcn@latest add <name>`
- **Framer Motion** (`motion/react`) for DOM-level animation; FriendGraph is SVG with CSS keyframe loops
- **Octokit** (REST + GraphQL) for GitHub data; **zod** validates env
- **Vercel Web Analytics** (`@vercel/analytics`, `<Analytics />` in `app/layout.tsx`): cookieless page views; it only reports from Vercel deployments
- **Bun** for install + local scripts: `bun run dev`, `bun run build`, `bunx tsc --noEmit`

## Single Source of Truth

Every user-visible string, number, or photo path lives in `content/*.ts`:

| File | What it controls |
|---|---|
| `content/profile.ts` | Name, tagline, bio, education, skills, socials, profile photo, resume path |
| `content/experience.ts` | Career timeline entries |
| `content/projects.ts` | 4 featured projects + their GitHub source (single repo or aggregated org) |
| `content/achievements.ts` | HackMIT, Dean's List, etc. |
| `content/hobbies.ts` | Badminton / Hiking / EDM copy + photo labels |
| `content/friends.ts` | Friend names + tag mapping for the graph |
| `content/song.ts` | Spotify track ID for the embed |
| `content/chapters.ts` | Chapter numerals, titles and nav labels (序 一 二 三 四 五) |

**Never hardcode user-visible data in a component.** If you find yourself typing Qihong's GPA, email, or a tag, check `content/` first and add/edit it there.

## Design Tokens

CSS variables in `app/globals.css`:
- Brand: `--brand` (#0891b2, marks and strokes only), `--brand-ink` (#0b5a6e, all accent text and focus rings), `--brand-purple` (#7c3aed)
- Surface: `--surface`, `--glass-bg`, `--glass-bg-hover`, `--glass-border`, `--glass-border-hover`
- Ink: `--ink`, `--ink-muted`, `--ink-faint`
- Fonts: `--font-display` (Space Grotesk), `--font-body` (DM Sans), `--font-mono` (Geist Mono)

shadcn's own tokens (`--primary`, `--accent`, `--card`, etc.) are kept intact so shadcn primitives render correctly. When restyling a shadcn component, prefer passing `className` — do not fork the primitive.

## Server vs Client

- **Default to Server Components.** `"use client"` only when a component uses state, effects, refs, canvas, or browser-only APIs.
- Current client components: `Navigation`, `Hero`, `Terminal`, `HanziChar`, `CommandPalette`, `StatusClock` (daypart sync), `CommitGraph`, `MiniActivityGraph`, `FriendGraph`, `FriendsClient`, `MediaViewer`, `RankHistoryTable`, `TopPlayedTabs`, `FadeInWhenVisible`, `MotionProvider`, `SectionHeader`, `CardSpotlight`, `CopyEmail`, `BackdropLantern`, `UnregisterServiceWorker`. For media queries in client code use `useMediaQuery` (`lib/use-media-query.ts`), which is hydration-safe.
- `components/friend-graph/` is a standalone, package-ready subfolder — no imports from `content/*` or `lib/*`. It's generic over a string-literal tag union, so callers get compile-time safety on tag keys: `<FriendGraph<"college" | "work">>`. Any domain-specific data stays in `content/friends.ts` and is threaded in via props.
- `Career`, `Projects`, `About`, `Hobbies`, `Friends` (the container) are Server Components so GitHub fetches and Spotify markup render without shipping a token or extra JS.

## GitHub Data

`lib/github.ts` exposes three helpers:
- `getRepoStats(owner, repo)` — single-repo stars + commit count + last push
- `getAggregateStats(repos[])` — sums stars/commits across a list (used for Shuttleverse's 6 microservices and Karp's 3 repos)
- `getContributions(username)` — 53-week daily contribution heatmap via GraphQL

All three fail open: they return zeros / synthetic data if `GITHUB_TOKEN` is missing or a call errors out, so the site still renders.

`app/page.tsx` sets `export const revalidate = 3600` → Vercel re-renders hourly via ISR. Keep every fetch the page renders cached (`next: { revalidate }`). A single `cache: "no-store"` silently turns `/` dynamic, and the helpers' `try/catch` blocks hide the bailout. After data-layer changes, `bun run build` should still list `/` and `/api/friends` as ○ with a 1h revalidate. Only the KuGou refresh cron (`readStoredAuth({ fresh: true })`) reads uncached.

## Secrets

- `GITHUB_TOKEN` — PAT with `public_repo` scope; set in `.env.local` for dev and in Vercel's project settings for prod
- `GITHUB_USERNAME` — defaults to `qihongw08`
- **Never use `NEXT_PUBLIC_*` prefix for the token** — it would leak into the client bundle.

## Animation Rules

- **DOM animation → Framer Motion.** Wrap reveal animations in `FadeInWhenVisible` (in `components/shared/`). Use `motion.*` elements with `whileInView={{...}}` + `viewport={{ once: true }}` for one-shot reveals.
- **Scroll-linked → CSS scroll timelines**, never `useScroll` or scroll listeners: `.scroll-rise`, `.career-*`, `.hero-recede` in `app/globals.css`. Animate transform/opacity only, and use `.glass-clear` on glass that moves with the scroll (no live blur). Ancestors clip with `overflow-clip`, not `overflow-hidden`, which would capture `view()`.
- **Every infinite loop** gets the `ambient-motion` class (or reads `useMotionPaused`) so the hero's pause button stills it.
- **FriendGraph** is three stacked SVGs (blurred tag blobs / looping ripples + edges / interactive tiles), each its own compositor layer, so the loops don't repaint the blur or the tiles. Loops are CSS keyframes scoped in the component and gated on `prefers-reduced-motion: reduce`.
- **No live `filter`/`backdrop-filter` on large or nested surfaces.** Glass blur lives only on `.glass-card`; bake static effects into images instead (see `scripts/bake-background.py`).
- **CSS keyframes** are fine for simple, always-on effects (floating orbs in Hero, pulsing LIVE indicator).

## Styling Rules

- Tailwind utility classes > inline styles > CSS-in-JS (banned).
- Inline `style={{...}}` only for (a) dynamic per-instance values (rotation, transform driven by JS) or (b) custom CSS-variable references the JIT can't see at build (`style={{ color: "var(--brand)" }}` is fine).
- No `any` in app code. No JSDoc. No file-header banners.
- Comments only when the *why* is non-obvious.

## When Adding a Section

1. Create `components/<section>/<Section>.tsx` (Server Component by default)
2. Add its data to a new `content/<section>.ts` file if it has editable content
3. Register it in `app/page.tsx`
4. Add the section id to `NAV_SECTIONS` in `components/Navigation.tsx`

## Commands

```bash
bun run dev        # local dev on :3000
bun run build      # production build
bun run start      # production server
bunx tsc --noEmit  # type-check
bun run lint       # eslint
```

## Performance harness

`scripts/perf/measure.mjs` measures the budgets in DESIGN.md against a production build (`bun run build && bun run start -- -p 3001`, then `ego-browser nodejs < scripts/perf/measure.mjs`). Re-take its baseline when the measuring machine changes.

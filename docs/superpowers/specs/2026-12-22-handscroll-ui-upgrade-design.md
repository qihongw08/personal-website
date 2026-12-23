# Handscroll UI Upgrade — Design

Status: draft for owner approval · 2026-12-22

## Intent

The site is technically solid now (bugs fixed, fast, accessible) but the owner finds it "pretty bland with subtle animations" and wants the experience taken to the next level. The upgrade should make the site memorable without turning it into a pile of effects: one concept, executed with craft.

The concept: **the page is a Chinese handscroll you travel through.** The site already sits on an ink-wash landscape (credited in DESIGN.md as Huang Gongwang's "Dwelling in the Fuchun Mountains") and already speaks "terminal". The upgrade gives the whole page an ink-and-paper motion language (ink bleeding into paper, brush strokes, red seal stamps, chapters numbered like a scroll), adds a few tactile details borrowed from the best personal sites, and turns the hero terminal into something visitors can actually use.

Audience (from `.impeccable.md`): friends, peers and engineers who linger and reward exploration; recruiters are a secondary read who still need to understand the work fast. Success: a visitor remembers the site as "the one that felt like unrolling a painting", plays with the terminal, and still finds every piece of content as quickly as today.

## Goals

- A coherent ink + terminal motion language across all sections (one ink gesture per section, not more).
- The backdrop drifts with scroll like a handscroll being unrolled.
- Sections read as chapters of the scroll (numerals, seal stamps, a scroll-progress ruler).
- Tactile details on cards and photos that reward hovering and dragging.
- A usable terminal and a ⌘K palette that let visitors navigate and discover.
- Ship in four phases; each phase is live-able on its own.

## Non-goals

- No new backdrop image. The owner chose to keep the current painting (`public/backgrounds/background-baked.jpg`); the full public-domain Fuchun scan was considered and declined.
- No WebGL / 3D, no canvas-wide generative art, no sound.
- No full dark mode. Time-of-day changes tint the backdrop only; cards and text stay light.
- No sideways scrolling, scroll hijacking, or hidden scrollbars.
- No content rewrite; copy changes only where a new feature needs new strings.

## Anti-goals (fails even if it "works")

- Feels themed or kitsch (a "Chinese restaurant menu" look): red, seals and brush marks are accents, never decoration on everything.
- Loses this week's performance: see budgets below.
- Motion that ignores reduced-motion settings, or effects that hide or delay content.
- A terminal that's required to find anything: every command has a normal UI equivalent.

## Constraints

- Stack stays: Next.js 16 App Router, React 19, Tailwind v4 tokens in `app/globals.css`, Framer Motion (`motion/react`), shadcn primitives in `components/ui/`, Bun.
- Rules from CLAUDE.md / DESIGN.md still apply: user-visible strings in `content/*.ts`; tokens in `globals.css`; Server Components by default; no CSS-in-JS; no live `filter`/`backdrop-filter` on large or nested surfaces; `.glass-card` / `.glass-tile` rules; `next/image` (or `optimizedSrc()`) for raster images.
- **Performance budgets** (measured as in this week's analysis: production build, cold cache, ego-browser phone profile = 412×823 @1.75x, 4× CPU, 150 ms RTT / 1.6 Mbps; desktop = 1440×900 @2x):
  - Phone LCP ≤ 1.3 s (today 1.14–1.18 s), TBT ≤ 50 ms (today ~0), CLS ≤ 0.02 (today 0.015).
  - Desktop scroll: p95 frame ≤ 12 ms, ≤ 1% frames over 33 ms (today 9.2 ms / 0.6%).
  - Added client JS ≤ 40 KB gzipped across all four phases; anything heavier loads lazily on use.
  - No continuous main-thread work while idle (loops pause off-screen and in hidden tabs, as the terminal name loop does now).
- **How the budgets are measured.** Nothing in the repo reproduces this week's numbers yet, so Phase 1 starts by checking in the harness (an `ego-browser nodejs` script under `scripts/perf/`) and re-baselining the current branch on the same machine. The method, as used this week:
  - Serve a production build (`bun run build`, then `bun run start -- -p 3001`). Load the page once unthrottled and scroll to the bottom so the image optimizer has cached its resized variants. Then measure with the browser cache disabled.
  - Install `PerformanceObserver`s for `largest-contentful-paint`, `layout-shift` and `longtask` before navigation (`Page.addScriptToEvaluateOnNewDocument`; re-register every round).
  - Report LCP = last LCP entry, CLS = sum of non-input shifts, TBT = sum of `(duration − 50 ms)` over long tasks after FCP.
  - Phone runs take the median of three loads with a 20 s observation window.
  - Desktop scroll: at 1440×900 @2x, record `requestAnimationFrame` intervals while sending 40 `mouse.wheel` steps of 220 px from the top of the page.
  - The ego-browser profile injects an extension content script into every page. Exclude it from network and CPU attribution.
- **Implementation note (builder's call).** At re-baseline, the unchanged branch measured phone LCP 848 / 2808 / 2796 ms. That's because ego-browser's injected extensions add up to about 1.5 s of pre-paint work whenever their compile cache is cold. So the harness (`scripts/perf/measure.mjs`) blocks the largest injected script in its own tab and judges phone LCP against that same-session baseline (≤ +10%) instead of 1.3 s. TBT and CLS stay absolute.
- **How the budgets apply.** LCP, TBT and CLS are absolute, as listed above. The scroll budget is relative to the display, because 9.2 ms was measured on a 120 Hz screen: p95 frame interval ≤ 1.5 × the refresh interval and ≤ the new baseline + 30%, and ≤ 1% of frames over 33 ms. The lantern keep-or-drop decision uses this relative rule.
- **Accessibility**: every animation has a static reduced-motion path; all new controls are keyboard-operable with visible focus; cursor-driven effects are off on touch (`hover: hover` and `pointer: fine` only).
- Browser support: scroll-driven CSS (`animation-timeline`) is used inside `@supports`, with a static or JS fallback; Chrome/Edge/Safari 26+ get the full effect.

## Approaches considered

1. **The Handscroll** — page as an unrolled scroll; ink-and-paper motion language; chapters, seals, progress ruler. Most distinctive and on-brand; needs discipline to avoid kitsch.
2. **Terminal-first** — interactive shell, ⌘K palette, decode-text headings, live status line, project "man pages". Loved by engineers, but terminal portfolios are common and it does less for non-technical visitors.
3. **Tactile** — cursor spotlight, focus dimming, springy icons, draggable polaroids, vinyl player, a small toy. Delightful but no unifying idea; heaviest JS.

**Picked: a blend** — the Handscroll as the spine, plus the interactive terminal and ⌘K from (2) and the spotlight, focus dimming and draggable polaroids from (3). The research behind this (first-hand survey of brittanychiang.com, rauno.me, emilkowal.ski, joshwcomeau.com, antfu.me, lynnandtonic.com, Zarcerog, Yichen Xie's portfolio, Lingdong Huang's shan-shui-inf) showed the memorable sites commit to one concept and keep the cheap details polished.

Backdrop options considered: (a) the full Fuchun handscroll scan from Wikimedia Commons (26,134×900 px, public domain) for a true unroll; (b) keep the current image with a gentle drift; (c) a generated landscape. **Owner picked (b).**

## The design

### Chapter system (shared by several phases)

Sections become chapters, keyed by section id, with metadata in a new `content/chapters.ts` (also the single source for the nav list that's hardcoded in `components/Navigation.tsx` today):

| id | numeral | title |
|---|---|---|
| home | 序 | Home |
| about | 一 | About Me |
| career | 二 | Career |
| projects | 三 | Projects |
| hobbies | 四 | Hobbies |
| friends | 五 | Friends |

The nav keeps its English labels ("Home", "About", …); the numerals are added beside them. The site's fonts have no CJK glyphs, so the numerals use a system CJK stack (`"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif`), as the terminal's Chinese line already does. No CJK web font is added.

### Phase 1 — Motion language and tactile basics

1. **Chapter headers.** `SectionHeader` shows the numeral (small, mono or display weight, `--ink-faint`) before the title. On a chapter's first entry into view, a small red **seal** (≈28 px square, rough-edged, 白文 style: light characters cut out of vermilion, reading **其鸿**) presses into place beside the title: quick scale-down + slight rotation settle, ~250 ms, once per page load. New token `--seal` (vermilion, e.g. `#b8322a`); the seal is the only large use of red on the page. The seal artwork is a static SVG in `public/` (glyph outlines from the Make Me a Hanzi data used by Hanzi Writer, Arphic license; attribution added to the repo).
2. **Ink-bleed titles.** Section titles reveal as ink soaking into paper: a one-shot masked reveal with an edge distortion (e.g. SVG `feTurbulence` + `feDisplacementMap` on a mask, ≤ 900 ms). After the reveal the title is plain, crisp text with no filter attached. Without SVG filter support, or with reduced motion: a plain fade.
3. **Brush underline.** The 56×4 gradient accent bar under each title becomes an SVG brush stroke (tapered, slightly dry-brush edge) in `--brand` that paints left to right right after the title reveal (stroke-dashoffset or a clip), ~600 ms.
4. **Card spotlight + focus dimming** (fine pointers only). Inside a hovered `.glass-lift` card, a soft radial highlight follows the pointer (CSS custom properties updated on `pointermove`; only the hovered card repaints). While one card in a group is hovered, its siblings dim to about 60% opacity (`:has()`), restoring on leave. Groups: project grid, career cards, hobby cards.
5. **Staggered reveals.** Within each section, direct content blocks enter ~90 ms apart; the hero terminal's output lines also stagger. Prefer CSS scroll-driven `view()` timelines inside `@supports`; otherwise keep `FadeInWhenVisible` with a delay per child.
6. **Copy email.** The email in About, the footer and (later) the terminal copies to the clipboard on click, with the label flipping to "Copied" for ~1.6 s and an announcement for screen readers; a small envelope icon beside it still opens the mail client.
7. **Springy micro-interactions.** Icon buttons (GitHub, Live, App Store), the nav logo and the scroll cue get a short spring on hover/press (Framer Motion springs or CSS `linear()` easing), with no overshoot beyond ~4%.

### Phase 2 — Handscroll drift and scroll navigation

1. **Backdrop drift.** The existing backdrop image translates horizontally as the page scrolls: about 15% of the image's rendered width over the full page height, with the view travelling right to left through the landscape the way a handscroll is unrolled (the image moves rightwards). The image layer is rendered wide enough that no edge ever shows at any viewport aspect, and the movement is compositor-only (`transform`), driven by a CSS scroll timeline on the fixed layer in `components/shared/GuohuaBackground.tsx`, with no JS fallback needed (unsupported browsers keep today's static backdrop). Reduced motion: static. DESIGN.md's "the guóhuà is static" rule is updated accordingly.
2. **Scroll ruler.** The bottom edge of the desktop nav becomes a thin ruler: tick marks at each chapter's position on the page, a filled segment showing progress, and a small numeral label on the current tick. Clicking a tick jumps to that chapter. Progress fill uses a scroll timeline (`scaleX`) where supported, otherwise the nav's existing scroll handler.
3. **Table-of-contents nav.** Desktop links show their numeral ("一 About"). The mobile drawer becomes a table of contents: label on the left, dotted leader, numeral on the right, current chapter in `--brand`.
4. **Career brush line.** The timeline's scroll-linked progress line becomes a brush stroke that paints downward as you scroll (varying width, slightly rough edge), and each card's dot "drops" in as ink when the stroke reaches it. Keep the existing static track for shape before scrolling. Career's current water-droplet splash and ripple rings on card reveal are retired: the brush line and ink-drop dots are this section's one ink gesture.
5. **Lantern.** On fine pointers, the backdrop clears slightly in a soft circle around the cursor (less cream wash, so the painting comes forward). This must not make every glass card's backdrop blur recompute on each pointer move; if desktop scroll/pointer frames exceed the budget, ship the card spotlight only and drop the lantern.

### Phase 3 — Interactive terminal, ⌘K, status line

1. **Terminal input.** After the boot sequence, the idle prompt accepts typing: a real, labeled `<input>` focused when the visitor clicks into the terminal (never auto-focused on load). Commands, with all strings in a new `content/terminal.ts`:
   - `help` — lists commands.
   - `whoami` / `about` — short bio card (name in EN and 中文, role, location, links).
   - `ls` — chapters; `ls projects` — project names.
   - `cd <chapter>` — scrolls to that chapter.
   - `cat <file>` — `about.txt`, `education.txt`, `skills.txt` from existing content.
   - `open <github|linkedin|email|project-name>` — opens the link (email copies, as in Phase 1).
   - `projects`, `experience` — short listings with links into the page.
   - `theme <dawn|day|dusk|night|auto>` — see Phase 4; before Phase 4 ships it replies that themes are coming.
   - `date` — current time in Brooklyn.
   - `history`, `clear`, `echo`.
   - Easter eggs: `sudo hire-me` (playful success line plus copy email), `rm -rf /` ("nice try"), `exit` (a joke; the terminal stays).
   - Tab completes commands and arguments; ↑/↓ walks history; unknown input prints `command not found: <x> — try help`.
   Output appends below the prompt in the existing terminal styling; the terminal grows to a max height and then scrolls internally. New output is announced via an `aria-live="polite"` log. The boot sequence, reduced-motion behaviour and name loop stay as they are.
2. **⌘K palette.** ⌘K / Ctrl+K opens a palette with groups: Chapters (jump), Projects (open), Links (GitHub, LinkedIn, email), Actions (copy email, theme). Fuzzy search, arrow keys, Enter, Esc; focus is trapped while open and returns afterwards. A small "⌘K" hint chip sits in the desktop nav; on mobile the palette is reachable from the drawer. Build on shadcn's `command` component if it fits the installed shadcn/Base UI setup; otherwise a small custom dialog that follows the lightbox's focus handling.
3. **Status line.** The footer gains a tmux-style status bar in mono: `brooklyn 9:41 pm · last commit 3h ago · ♪ <song>`. Brooklyn time is live on the client (America/New_York, updates each minute). Last commit comes from the existing GitHub data layer (ISR, hourly), with relative time computed on the client. The song is the first track from the existing KuGou data (or a "now playing" endpoint if `lib/kugou.ts` already has one).

### Phase 4 — Delight

1. **Calligraphy name.** In the terminal's Chinese name line, "你好，我是" types as today and 吴其鸿 is then written stroke by stroke (Hanzi Writer, ~10 KB gzipped, loaded on first use; stroke data for the three characters vendored in `public/` with the Arphic license). The written characters match the line's size and colour. Reduced motion: static characters. The EN ↔ CN loop keeps working (erase, retype) and keeps pausing off-screen.
2. **Pick up and reshuffle polaroids.** Photos stay inside their strip; they never land on the card's title or stats (that would hide content, an anti-goal).
   - **Picking up:** pressing and moving a polaroid lifts it: it straightens, scales to about 1.08 and gains a deeper shadow. On touch, it lifts after a ~200 ms press, so a plain swipe still scrolls the strip.
   - **Moving:** dragging along the strip moves the photo, and its neighbours slide aside with springs. Near the strip's edge, the strip scrolls itself.
   - **Dropping:** releasing settles the photo into its new slot with a fresh slight tilt.
   - **Rules:** a tap or click without movement still opens the lightbox, and the lightbox follows the current on-screen order. The order resets on reload. Keyboard users keep today's behaviour (no reordering).
   - The strip's `overflow-x` scroller, edge fades and arrows stay as they are.
3. **Time-of-day tint.** The backdrop's cream wash shifts with Brooklyn local time: dawn (05–08) rose, day (08–17) neutral as today, dusk (17–20) amber, night (20–05) ink blue. Cards and text keep their light styling and AA contrast. The terminal `theme` command and the ⌘K palette override it (saved in `localStorage`; `auto` returns to the clock). Manual changes animate as ink spreading from the trigger point (View Transitions circle clip) where supported; otherwise an instant swap.

### Docs to update alongside the code

- `DESIGN.md`: motion principles (ink language, seal rules, one ink gesture per section), new tokens (`--seal`, time-of-day wash tints, ruler), chapter system, terminal and palette patterns, the backdrop drift.
- `.impeccable.md`: replace the "animation maximalism" anti-reference and "nothing loops for vibes" with the new stance: bold but purposeful motion within the performance budgets above.
- `CLAUDE.md` / `AGENTS.md`: new client components and content files.

## Calls made during review (owner can override)

- Polaroids reshuffle within their strip instead of being tossed anywhere on the card, because free tossing would cover content. A card-level toss is possible, but it means restructuring the photo strip component.
- Speed budgets: the measurement method is written down above, and the scroll budget is relative to the display's refresh rate and to a fresh baseline.
- Career's water-droplet ripple retires in favour of the brush line and ink-drop dots (one ink gesture per section).
- Chapter numerals use the system's Chinese font; no web font is added.
- The seal reads 其鸿 (given name), 白文 style.
- The time-of-day effect tints the backdrop only; it is not a full dark mode.

## Calls made during implementation

- Polaroid reshuffling is mouse and pen only. A touch long-press drag fights the strip's native sideways scrolling (the browser claims the pan before the drag can start), so touch keeps swipe-to-scroll and tap-to-open.
- The status line shows the last GitHub push from the events feed, not the last commit; org repos' push dates would include teammates.
- The ruler's chapter labels appear as native tooltips on the ticks rather than a floating label, to keep the nav uncluttered.
- Chapter numerals show in the desktop nav from the `lg` breakpoint up; at `md` the row would overflow.
- The lantern was kept: the pointer sweep measured p95 9.0 ms against an 8.5 ms baseline.

## Changes after launch

- The terminal's command input (Phase 3.1) was removed at the owner's request; it wasn't useful. The terminal is display-only again and ends on an idle prompt. The ⌘K palette still covers navigation and actions.
- The footer status line (Phase 3.3) was removed at the owner's request.
- Section headings no longer show the chapter numeral or the 其鸿 seal, at the owner's request; the nav, table of contents and ⌘K palette keep the numerals.
- The horizontal backdrop drift was replaced by a vertical hanging-scroll pan, and the backdrop was re-baked without blur. See `2026-12-23-hanging-scroll-backdrop-design.md`.

## Left to the builder

- Exact durations and easings within the ranges above; the precise ink-bleed and brush techniques, as long as they end in crisp, filter-free content.
- How the seal SVG is produced, file layout, and component boundaries.
- Whether staggered reveals use scroll timelines or Framer Motion in each section.
- The ⌘K implementation choice (shadcn `command` vs custom) and fuzzy matching.
- How the scroll ruler computes tick positions (it must survive the Projects/Hobbies sections streaming in).
- Phase order within a phase, and whether a phase ships as one PR or several.

Each phase is verified the same way as this week's work: type-check, lint, production build, the ego-browser phone and desktop profiles against the budgets above, a reduced-motion pass and a mobile pass.

# Design System

Source of truth for visual, interaction, and motion decisions across the site. Consult this before introducing new colors, spacing values, typography, or components. If a need arises that isn't covered here, add it to this doc in the same PR as the change.

---

## Principles

1. **Quiet, not loud.** The site is a resume artifact first. Design choices should frame the content, never upstage it.
2. **Motion speaks ink.** The page reads as a handscroll: chapters stamp, titles bleed in, brushes paint, the backdrop drifts. One ink gesture per section, never more; every effect has a still reduced-motion path, and loops pause off-screen.
3. **One surface palette.** The whole site reads as one canvas: cream background, glass cards, cyan accents. Resist adding new background colors or card styles.
4. **Terminal + editorial.** Monospace for metadata / commands; display serif-feel sans for headings; humanist sans for body.
5. **Edit content, not components.** Visible text, numbers, and image paths live in `content/*.ts`. Visual tokens live in `app/globals.css`. Never hardcode either in a component.

---

## Color Tokens

All colors are defined as CSS custom properties in `app/globals.css`. Use token names — not raw hex — in components (`var(--brand)`, `text-[var(--ink)]`, etc.).

### Brand
| Token | Value | Role |
|---|---|---|
| `--brand` | `#0891b2` (cyan-600) | Marks only: brush strokes, bullets, cursors, graph lines. 3.4:1 on cream, so never text |
| `--brand-ink` | `#0b5a6e` | Accent text (links, roles, active nav), hover text, focus rings |
| `--brand-purple` | `#7c3aed` (violet-600) | Secondary accent for radial gradients, hobby category (EDM), graph edges |

### Surface
| Token | Value | Role |
|---|---|---|
| `--surface` | `#f8f7f4` | Page background (warm cream) |
| `--glass-bg` | `rgba(248,247,244,0.58)` | Card fill (liquid-glass, cream tint) |
| `--glass-bg-hover` | `rgba(248,247,244,0.7)` | Card hover fill |
| `--glass-sheen` | 135° white gradient, 0.42 → 0.08 → 0.18 | Specular sheen layered over `--glass-bg` |
| `--glass-blur` | `blur(18px) saturate(1.7)` | Backdrop filter for `.glass-card` |
| `--glass-border` | `rgba(255,255,255,0.6)` | Inner-highlight rim — bright, reads as glass edge |
| `--glass-border-hover` | `rgba(8,145,178,0.35)` | Card borders on hover — cyan tint |
| `--glass-highlight` | `rgba(255,255,255,0.75)` | Inset top-edge highlight in `box-shadow` |
| `--glass-shadow` | `0 12px 36px rgba(26,26,46,0.12), 0 2px 6px rgba(26,26,46,0.05), inset 0 1px 0 var(--glass-highlight), inset 0 -1px 0 rgba(255,255,255,0.25)` | Outer depth + top/bottom specular rims |
| `--glass-tile-shadow` | small drop + bright top/left/bottom inset rims | Depth for `.glass-tile` |

| `--glass-clear-bg` / `-hover` | `rgba(248,247,244,0.66)` / `0.76` | Fill for `.glass-clear`, glass with no live blur |
| `--paper` / `--paper-edge` | `rgba(251,250,247,0.95)` / `rgba(26,26,46,0.1)` | Near-opaque surface with no blur (footer, graph buttons) |

### Ink (text)
| Token | Value | Role |
|---|---|---|
| `--ink` | `#1a1a2e` | Primary text: headings, emphasized body |
| `--ink-muted` | `rgba(26,26,46,0.88)` | Secondary text: body prose, descriptions |
| `--ink-faint` | `rgba(26,26,46,0.78)` | Tertiary text: captions, meta, placeholders (meets WCAG AA on cards in every daypart; text directly on the painting uses `--ink`) |

### Status Palette
Used for project cards and state pills. Defined in `content/projects.ts`:
| Status | Color |
|---|---|
| Deployed | `#166534` (green-800) |
| Active | `#854d0e` (yellow-800) |
| Archived | `#4b5563` (gray-600) |

### shadcn Token Mapping
shadcn primitives read `--primary`, `--accent`, `--card`, etc. These are **aliased** to our tokens in `globals.css`:
- `--primary` → `var(--brand)`
- `--card-foreground` → `var(--ink)`
- `--border` → `var(--glass-border)`
- `--ring` → `var(--brand)`

**Never override shadcn's tokens directly** — they cascade. Adjust ours instead.

---

## Typography

Loaded via `next/font/google` in `app/layout.tsx`.

| Token | Family | Weight | Usage |
|---|---|---|---|
| `--font-display` | Space Grotesk | 500–700 | H1/H2/H3, numerics in stat cards, project/company names |
| `--font-body` | DM Sans | 400–500 | All prose, descriptions, labels |
| `--font-mono` | Geist Mono | 400–500 | Terminal, commands, timestamps, contribution graph labels, tags |

### Scale
Headings use `clamp()` for fluid scaling.

| Role | Size (clamp) | Weight | Tracking |
|---|---|---|---|
| Hero terminal name | `clamp(24px, 4vw, 36px)` | 700 | normal |
| Section header | `clamp(32px, 5vw, 48px)` | 700 | normal |
| Project name | `20px` | 700 | normal |
| Company | `20–22px` | 700 | normal |
| Career role, description | `16px` | 400–500 | normal |
| Bio | `17px` | 400 | normal |
| Description / secondary | `15px` | 400 | normal |
| Caption | `13px` | 400 | normal |
| Meta (mono) | `12px` | 500 | `1–2px` letter-spacing, UPPERCASE |
| Pill / tag (mono) | `12px` | 500 | `1px` letter-spacing |

`12px` is the floor for page text, mono labels included. Friend Graph text scales with its zoom; the zoom buttons bring it to a readable size.

### Line Height
- Prose: `1.7`
- Tight UI / captions: `1.5–1.6`
- Display headings: `1.15`

---

## Spacing Scale

Tailwind's default scale (4px base). Preferred increments for layout:
- Inside cards: `24px` (`p-6`)
- Between card internals: `10px` / `14px` / `20px`
- Section vertical padding: `pt-[140px] pb-[100px]`
- Section horizontal padding: `px-10` (40px)
- Max content width: `1100px` (via `max-w-[1100px] mx-auto`)
- Grid gaps: `12px` (projects, tight) / `16px` (hobbies, normal)

---

## Radii

| Token | Value | Usage |
|---|---|---|
| `--radius` | `0.75rem` (12px) | shadcn default base |
| `rounded-md` | 8px | Inner photo thumbnails |
| `rounded-lg` | 10px | Button / icon containers |
| `rounded-xl` | 12px | Cards, graph containers |
| `rounded-2xl` | 16px | Friends graph container |
| `rounded-full` | 9999px | Status dots, nav pills |

---

## Shadows & Depth

Lean on borders + background shifts for depth, not shadows. Shadow use cases:
- Terminal hero: `0 8px 40px rgba(0,0,0,0.06)` — signature anchor element
- Active status dot: `0 0 12px rgba(8,145,178,0.4)` — glow, not shadow

Do **not** add shadows to cards or buttons. Use border color and bg shift for hover states.

---

## Motion

See `CLAUDE.md` for the framework choice rationale. Quick rules:

### Reduced motion
- `MotionProvider` (`components/shared/`) wraps the app in `<MotionConfig reducedMotion="user">`: for visitors who ask for reduced motion, Framer drops transform animations and keeps opacity fades.
- The global CSS rule in `globals.css` collapses CSS animations and transitions.
- The hero terminal renders its final state instantly (no typing, no name loop).
- Read the preference with `useMediaQuery(REDUCED_MOTION_QUERY)` from `lib/use-media-query.ts`. It returns `false` during SSR and hydration, so it never causes a hydration mismatch.

### Framer Motion (`motion/react`)
Use for all DOM motion:
- Scroll reveals: `<FadeInWhenVisible>` wrapper (already in `components/shared/`)
- Hover transforms on interactive cards
- `AnimatePresence` for mount/unmount

### Scroll-linked (CSS scroll timelines)
Scroll-linked motion is CSS only (`animation-timeline`), on `transform` and `opacity`, so the compositor runs it with no JS per frame. It sits inside `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`; the unanimated styles are the finished state.
- **Career:** cards rise and grow over their first 220px of entry, the brush spine is uncovered in place (a mask and its content slide in opposite directions, so nothing stretches), and an ink dot stamps each ring as the brush tip, 65% down the viewport, arrives.
- **Projects:** `.scroll-rise`, with a larger `--rise` on the right column.
- **Hero:** `.hero-recede` lets the terminal sink back as the page leaves it.

Rules: put `.glass-clear` on cards that move with the scroll. Live blur there measured 19 fps against 42 without it (headless, no GPU). Fading a glass card also switches its blur off until it reaches opacity 1, so `.scroll-rise` is transform-only. Don't put `overflow: hidden` on an ancestor; it captures `view()`, so use `overflow: clip`. When an element's own transform would feed back into its progress, read a named timeline on a still parent (`--career-entry`).

### Pausing
The hero terminal's pause button (`lib/motion-pause.ts`) stills every loop on the page (WCAG 2.2.2). Give each new infinite animation the `ambient-motion` class.

### SVG + CSS loops
`FriendGraph` is SVG, not canvas. Its looping effects (root ripples, flowing dashed edges) are CSS keyframes on a separate SVG layer from the blurred tag blobs and the tiles, so a loop only repaints its own layer. Animate with `transform` / `opacity` / `stroke-dashoffset`, never geometry attributes like `r`.

Gate looping animations on `prefers-reduced-motion`. Avoid `filter: blur()` on animated elements; use a soft gradient instead.

### Curves
- Reveal / settling: `cubic-bezier(0.16, 1, 0.3, 1)` (fast start, slow settle)
- Hover feedback: default Framer spring or `ease-out 0.2s`
- Scroll-linked: linear (physics should drive feel)

### Easing tokens
- `--ease-out-expo`: `cubic-bezier(0.16, 1, 0.3, 1)`, reveals and settling.
- `--ease-spring`: a `linear()` damped spring (~4.5% overshoot, ~0.69 s). Use it for hover/press on tiles and the nav logo, behind `@supports (transition-timing-function: linear(0, 1))`.

### Durations
- Micro (hover, focus): `150–250ms`
- Section reveal: `600–900ms`
- Orb floats / ambient: `8–10s`

Never animate opacity/transform separately where a single `whileInView` suffices.

Never fade above-the-fold content in from `opacity: 0`; start at `0.01`, as the hero's `riseIn` does. Chrome ignores content painted at opacity 0 when measuring Largest Contentful Paint, and a compositor-only fade never repaints it. On slow phones that pushed LCP about 1.5 s past the moment the hero actually appeared.

Long-running loops (the terminal's name loop) pause while off-screen or while the tab is hidden, and live in the smallest component that needs to re-render.

Don't animate `x` / `y` / `scale` with Framer on an element that is itself a `.glass-tile` or `.glass-lift` card. Framer leaves an inline `transform` behind, which overrides the CSS hover lift. Animate opacity only, or animate a wrapper.

---

## Component Patterns

### Glass Card (Liquid Glass)
The universal container. Use the `.glass-card` utility class (declared in `app/globals.css`) on any element that should read as a card.
```
background: var(--glass-sheen), var(--glass-bg)  // specular sheen over 58% cream
border: 1px solid var(--glass-border)            // bright white highlight rim
backdrop-filter: var(--glass-blur)               // blur(18px) saturate(1.7)
box-shadow: var(--glass-shadow)                  // outer depth + top/bottom rims
transition: 300ms on bg / border / shadow
hover: border → cyan-tinted, bg → 70%
```
The backdrop blur is what makes text behind the card frost out — visually separating content from the guóhuà backdrop. Always compose with Tailwind classes for layout (`rounded-xl`, `p-6`, `flex`, etc.); never restate the fill/border/blur inline.

Also available: `<GlassCard>` React component in `components/shared/` which applies the class plus a default `rounded-xl`.

Write only the unprefixed `backdrop-filter`. Lightning CSS adds `-webkit-` itself, and a hand-written prefixed line makes it drop the unprefixed one, which turns the blur off in Chrome.

### Card Lift (hover)
Add `.glass-lift` next to `.glass-card` on **stand-alone content cards**: project cards, career cards, and the League / Hiking / EDM / Badminton hobby cards. On hover the card rises 4px with a deeper shadow and a faint cyan glow, on top of the usual cyan border and brighter fill.
- Not on section-wide containers (hero terminal, Friends graph, Top Played, the Hackathons strip, the commit graph); their contents have their own hover.
- Only for real pointers (`hover: hover` and `pointer: fine`). No lift under reduced motion.
- Don't add `whileHover` transforms from Framer Motion on glass cards; use this class so every card moves the same way.

### Glass Tile (nested glass)
For glass elements *inside* a `.glass-card`: song tiles, League mastery tiles, icon buttons, the App Store / op.gg badges, skill chips, segmented tabs. Use `.glass-tile`. Never put `.glass-card` inside `.glass-card`.
```
background: 150° white gradient, 0.62 → 0.22 → 0.34
border: 1px solid rgba(255,255,255,0.7)
box-shadow: var(--glass-tile-shadow)
hover (a / button / li only): brighter gradient, cyan border, soft cyan glow, lift 2px (no lift under reduced motion)
```
Tiles have **no** backdrop-filter. The parent card's backdrop-filter makes it a backdrop root, so a tile could only blur the card's own flat fill, not the page; each tile blur would cost a pass per scroll frame for no visible gain. The gradient sheen and bright rims are what make it read as glass. Compose layout, radius and text color with Tailwind; don't add inline backgrounds.

### Meta Pill (tag / status / category)
```
font: mono 12px
letter-spacing: 1px
text-transform: uppercase
padding: 3px 8px
border-radius: 4px
border: 1px solid var(--glass-border)
background: rgba(0,0,0,0.03)
```
Status pills color the text + dot using status palette. Tag pills use `--ink-muted`.

### Button
Prefer `shadcn/ui` `<Button>` with `variant="outline"` or `variant="ghost"` for secondary actions. For the hero-style dashed-underline link, use `<DashedLink>` (`components/shared/`): `--brand-ink` text over a dashed underline that turns solid on hover. Off-site URLs open in a new tab; `mailto:` and in-page links don't. Used in the terminal and the footer.

### Images
- Every raster image goes through the Next optimizer. Use `next/image` with its real rendered size, or `sizes` when the size varies. The profile photo source is a 4284×5712, 5 MB phone shot; served raw, it took 27 s on a slow phone connection.
- Where `next/image` can't go (avatars inside the SVG friend graph), pass `optimizedSrc(url, px)` from `lib/image.ts` to a plain `<img>`. It only rewrites hosts the optimizer allows (`images.remotePatterns`).
- Images of unknown shape (company logos) use `width={0} height={0}` plus `sizes`, with a `min-w-*` slot so nothing shifts when they load.
- Below-the-fold images stay lazy (the `next/image` default), and only fonts used above the fold are preloaded. Caveat sets `preload: false`.

### Navigation
- Links are real anchors (`href="#about"`), so they can be middle-clicked and copied, and they update the URL. `html { scroll-padding-top: 16px }` lands each section with its own top padding clearing the 64px bar. No JS offsets.
- Active section: the last section whose top has crossed 35% of the viewport (the last section once the page bottoms out). It is recomputed on scroll, so sections that stream in behind Suspense are picked up.
- The active link gets the section-header accent bar (2px, `--brand` fading right). It slides between links via a Framer `layoutId`. An invisible bold copy of each label reserves its width, so the row never shifts.
- The mobile drawer and its scrim are siblings of `<nav>`, not children. The nav's own `backdrop-filter` would make it the drawer's backdrop root (no blur of the page) and the containing block for the `fixed` scrim. The drawer closes on Escape, on link tap, and when the viewport crosses `md`.

### Photo strip (MediaViewer `strip`)
Horizontal scroller with the scrollbar hidden (`no-scrollbar` utility). It signals overflow in two ways instead:
- A 32px `mask-image` edge fade on each side that has more content.
- On fine pointers only, `.glass-tile` round arrow buttons that appear on hover and scroll by 80% of the width. They are `tabIndex={-1}`: keyboard users tab through the tiles, and the browser scrolls each one into view.

Polaroid tilt lives on the inner frame (`rotate-(--tilt)`), so hover and `:focus-visible` straighten it. On mouse and pen, a polaroid can be picked up and reshuffled within its strip (Framer `Reorder`). It lifts, straightens and gains a deeper shadow; neighbours slide aside; the strip scrolls near its ends; and it drops with a fresh tilt. A click without movement still opens the lightbox, which follows the on-screen order, and the order resets on reload. Touch keeps swipe-to-scroll and tap-to-open, because a long-press drag would fight the strip's native sideways scrolling (a builder's call, which narrows the spec). Video tiles attach their `src` only when near the viewport, so they paint a real frame without loading every video up front.

### Lightbox
Portal to `body`, `role="dialog"` + `aria-modal`. It fades in while the card rises from `scale 0.96`. Focus moves to Close, Tab is trapped inside, and focus returns to the opening polaroid on close. Escape and ←/→ work (arrows are left alone while a video has focus). Images can be swiped or dragged sideways, and the neighbouring images preload.

### Footer
The credit line, the social links as `<DashedLink>`s (the same `github/ linkedin/ email/` set as the terminal), and a mono `↑ Top` link. It is a row on md+ and stacks centered on mobile.

### App Store badge
Project cards with an `appStoreUrl` show a compact "App Store" badge in place of the Live button. It matches the card's other icon buttons: `h-8 rounded-lg`, `--glass-border` border, `rgba(0,0,0,0.03)` background, `--ink` text, and on hover `--glass-border-hover` + `--brand` text. Apple mark + label.

### Section Header (chapters)
Each section is a chapter (`content/chapters.ts`). `<SectionHeader chapter="…" />` renders:
- **Title:** left-aligned, in the display font. On first view it bleeds in like ink on rice paper: a one-shot SVG `feDisplacementMap` relaxing to zero over 900 ms, after which the filter comes off so the title is plain, crisp text. Reduced motion shows it settled.
- **Numeral:** the chapter's 一 to 五 beside the title, written once, stroke by stroke, by the same `HanziChar` (Hanzi Writer) as the terminal's name. Its data is in `public/hanzi`. Reduced motion shows it whole.
Defined as `<SectionHeader>` in `components/shared/`.

### Career timeline
Jobs are grouped by year. Each year appears once, sticking beside its jobs on lg+ and heading them below lg; the cards show months only. A range that spans years puts both in the heading (`2021–23`). A brush spine carries a ring per entry, with one `.glass-card.glass-clear.glass-lift` per role. The status pill shows only for Active and Incoming roles, since a past date already says the rest.

### Card spotlight
Fine pointers only. `CardSpotlight` (one page-wide listener) writes `--spot-x/--spot-y` on the hovered `.glass-lift` card, and its `::before` paints a soft cyan light between the glass and the content. Siblings are never dimmed on hover: it dropped their text below AA.

### Terminal name loop
The hero terminal is display-only: it boots, then rests on an idle `❯` prompt. Its Chinese line types 你好，我是, then writes 吴其鸿 stroke by stroke (`HanziChar`; Hanzi Writer loads on first use, and the stroke data lives in `public/hanzi` with the Arphic license). The greeting's characters come from the same stroke data, shown whole as they're typed (`animate={false}`), so the line is one brush hand rather than system type beside calligraphy; its punctuation is regular weight. The loop pauses off-screen and in hidden tabs.

### Command palette
⌘K / Ctrl K anywhere, the nav chip, or the mobile drawer's "Search & commands" opens `CommandPalette`.
- **Groups:** Chapters, Projects, Links (copy email shows "Copied"), Theme.
- **Keyboard:** a combobox with `aria-activedescendant`. Arrows move, Enter chooses, Esc closes, Tab stays in the search, and focus returns to the opener.


### Section Layout
Every top-level section follows:
```tsx
<section id="..." className="mx-auto max-w-[1100px] px-10 pt-[140px] pb-[100px]">
  <FadeInWhenVisible>
    <SectionHeader title="..." />
    {/* content */}
  </FadeInWhenVisible>
</section>
```

---

## Background System

The site renders on a **continuous ink-wash (guóhuà) backdrop**, not on a solid surface with per-section treatments. This matters for layering decisions, so everything here is load-bearing.

### Component
[`components/shared/GuohuaBackground.tsx`](components/shared/GuohuaBackground.tsx) — server-rendered. The artwork is a modern digital ink-landscape illustration (green karst peaks, birds, a misty lake); its origin and license aren't recorded. The original lives at `assets/background-source.jpg`. `scripts/bake-background.py` bakes a 0.7 fade over the cream surface into two served files in `public/backgrounds/`: `backdrop-wide.jpg` (the full 4032×2688 painting) and `backdrop-phone.jpg` (a 1:2.6 strip through the left peaks, for portrait phones). No blur or displacement: the painting stays crisp, and the wash does the softening. Never apply live `filter`s to this layer: every glass card's backdrop blur samples it on each scroll frame. To change the look, edit the script and re-run it. Mounted **once** in [`app/layout.tsx`](app/layout.tsx) as a sibling to the children wrapper.

### Positioning model
- The background wrapper is `position: fixed; inset: 0; z-index: 0; pointer-events: none`. It stays in place while the page scrolls — that's what makes the landscape read as continuous across sections.
- All content sits inside `<div class="relative z-10">{children}</div>`. Sections don't need any z-index of their own to clear the background.
- **Rule**: never introduce another `position: fixed` layer with `z-index: 0`. If you need a global overlay (a scroll-tracking bar, etc.), use a different z-index range (`z-[30]+`) and live above the content.

### Composition (back → front)
1. **Painting** — `<picture>` built with `getImageProps` (phone strip under `(max-width: 767px) and (orientation: portrait)`, the wide painting otherwise), `object-cover`; the fade is pre-baked into the files
2. **Wash + vignette** — one overlay `div` with two backgrounds: a vertical cream gradient `rgba(248,247,244,0.6 → 0.5 → 0.65)` for legibility, and a radial gradient biasing the cream toward the viewport edges so section headers and the footer read cleanly

Opacity + overlay are tuned so the painting reads as atmosphere, not a photograph.

### Rules
- **Don't add** decorative fixed-position elements (gradients, orbs) to individual sections without coordinating with this layer.
- **Card transparency** is tuned against measured contrast. Before making a card more see-through, check its text over the darkest part of the painting, in the night tint, and keep it at 4.5:1 or better.
- **Replacing or restyling** the backdrop means editing `GuohuaBackground.tsx` only. It's the single source of truth for the artwork.
- **Hanging-scroll pan:** the painting layer (`.hanging-scroll`) is taller than the viewport by `--pan` (25lvh; 15lvh on portrait phones, so the strip is never stretched much) and rises by that distance across the page's scroll range. The view travels down the painting like a hanging scroll: sky and birds behind the hero, peaks mid-page, the lake at the footer. It's a CSS scroll timeline, compositor-only, inside `@supports` and `prefers-reduced-motion: no-preference`; without either, the backdrop is still at the top.
- **Lantern:** on fine pointers, `BackdropLantern` is a soft 520 px circle around the cursor showing the painting under a thinner wash. The circle and its inner copy move in opposite directions by transform only. It's off under reduced motion.
- **Time of day:** `html[data-daypart]` (`lib/daypart.ts`, set before paint by an inline script) tints the wash with a flat translucent `--daypart-tint`: dawn rose, day none, dusk amber, night ink blue. No blend modes, and cards keep their light styling. Pinned tints spread like ink from the trigger point (View Transitions).

---

## Performance budget

Measure with `scripts/perf/measure.mjs` (an ego-browser script; usage at its top) against a production build.
- **Phone paint time:** judged against a baseline from the same session (≤ +10%), because the measuring browser's injected extensions make absolute numbers machine-dependent.
- **Absolute limits:** blocking time ≤ 50 ms and layout shift ≤ 0.02.
- **Desktop scroll and cursor sweeps:** p95 frame ≤ 1.5× the display's refresh interval.
- **Adaptive-refresh displays:** on ProMotion screens, idle frames stretch to ~100 ms with no main-thread work. Measure while scrolling, and repeat runs before believing a single outlier.

## Accessibility

- All text must meet WCAG AA against `--surface` and glass-card surfaces. `--ink-faint` (0.78 alpha) is the floor on cards, and text on the bare painting uses `--ink`. Check night as well as day: its tint darkens the painting. Do not drop text opacity below it; use lighter weights or smaller size if you need more visual recession.
- Looping animations in `FriendGraph` must respect `prefers-reduced-motion: reduce`.
- Focus rings: one global `:focus-visible` style in `globals.css`, a `2px solid var(--brand-ink)` outline at `2px` offset that follows border radius. Never `outline: none` without a replacement.
- A "Skip to content" link is the first tab stop, and it targets `<main id="main">`.
- The page has one `<h1>`, the name, which is visually hidden inside the terminal. Screen readers get the finished terminal text once; the typed characters are `aria-hidden`.
- Tabs follow the WAI-ARIA pattern: one tab stop, ←/→/Home/End to move, plus `aria-controls` and a `tabpanel`.
- Alt text on every `<Image>`. Empty `alt=""` on decorative SVG / canvas with `aria-hidden`.
- Terminal input is labeled via `aria-label`.
- Tab order matches reading order; no `tabindex` above 0.

---

## Writing Voice

- **Second person sparingly** — this is a portfolio, not marketing copy.
- **Numerics: signal concreteness.** "1.2M+ documents", "60% efficiency" > "many", "significantly".
- **No exclamation marks.**
- **Terminal commands are lowercase** unless referencing an env var (`$NAME_EN`).
- **Headings in Title Case**, body in sentence case.

---

## Friend Graph

Reusable, package-ready component at `components/friend-graph/`. Generic over a string-literal tag union so callers get compile-time tag safety: `<FriendGraph<"college" | "work">>`.

**Layout**
- Root node centered in a 1600×900 viewBox, auto-connected to every cluster.
- Friends grouped by their sorted tag signature — friends with identical tag sets form one cluster; multi-tag friends form singleton clusters.
- Clusters distributed on an ellipse (Rx 360–460, Ry 200–280) around the root.

**Visual**
- Cluster frame: dashed `6 5` stroke, 16px corner radius, tag-tinted at `55` alpha (fill at `0a`).
- Cluster label: uppercase tag label(s) joined by ` · ` in Geist Mono, 11px, 1.5px tracking, tag color.
- Friend tile: 136×140, clear glass (white sheen, bright rim, drop shadow, no blur), rounded 14px, 52px avatar + name (Space Grotesk 15/600) + optional headline (Geist Mono 12). Tiles never overlap in the initial layout.
- Root tile: 160×180, 72px avatar, double-layer shadow with brand-cyan glow.
- Avatars without a photo, or whose photo fails to load, show tag-tinted initials. Never a broken-image glyph.
- Photo source order (resolved in `lib/linkedin.ts`): the scrape's permanent Blob copy (`linkedin-profile/photos/`), then LinkedIn's signed URL while it's unexpired, then `friendPhotoOverrides`. The root falls back to the site's own profile photo.
- Root edges: dashed `5 6` stroke in `--brand` at 45% opacity.
- Bridge edges (clusters sharing a tag): dashed `3 6` stroke in `--ink-faint` at 35% opacity.

**Motion**
- Static layout — positions are deterministic (friends sorted by `id` before clustering to keep SSR output stable).
- Staggered reveal (0.08s per cluster) on scroll via `whileInView` with fade + subtle scale.
- Hover lifts a tile by 3px with a tag-tinted glow; `useReducedMotion` collapses to instant state.

**Interaction**
- Scroll-wheel zoom (0.3×–3×) centered on the cursor; cancels page scroll while over the SVG.
- Click-and-drag anywhere on empty canvas to pan. Pointer capture keeps the gesture alive outside the SVG bounds. Interactive targets (buttons, links) opt out of pan so clicks still work.
- Zoom in / out / reset buttons do the same without a wheel or pinch. Each grip moves its tile with the arrow keys as well as by dragging.
- Cursor toggles between `grab` and `grabbing`; `touch-action: none` enables smooth trackpad pan on touch devices.

**Portability**
- No imports from `content/*` or `lib/*`. Colors fall back to hex when CSS vars are absent (`var(--brand, #0891b2)`), so the component works outside this site.
- Images use plain `<img loading="lazy">` inside `<foreignObject>` — no Next.js coupling. When extracting to npm, the only dependency is `motion/react`.

---

## When to Extend

If the design calls for something not in this document:

1. Check whether an existing token / pattern almost fits — reuse.
2. If you need a new token, add it to `:root` in `globals.css` and document here in the same commit.
3. If you need a new component, check whether a shadcn primitive exists first. Install with `bunx shadcn@latest add <name>`. Style via `className`, not forks.
4. Never introduce a new color without a token name.
5. Never introduce CSS-in-JS libraries.

---

## Reference

- Component tokens are declared in [app/globals.css](app/globals.css)
- Brand / motion rationale lives in [CLAUDE.md](CLAUDE.md)
- Content surfaces lives in [content/](content/)

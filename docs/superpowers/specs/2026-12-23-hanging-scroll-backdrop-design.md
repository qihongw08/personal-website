# Hanging-scroll backdrop

## Why

Two problems the owner raised with the ink-landscape backdrop:

1. **It looks like a bad-quality photo.** On phones especially, it reads as a low-res, smeared image, not soft ink.
2. **It moves the wrong way.** The backdrop slides sideways while the content scrolls down, and the mismatch feels off.

The causes:
- **Magnified on phones.** The image is landscape (3:2). On a tall phone screen, `object-cover` fills the height, so only the right third shows (the pine), about 3× larger than on desktop.
- **Too small a file.** The served file is 2560×1707, which phones and Retina desktops stretch a further ~1.2–1.5×.
- **Smear baked in.** The bake adds a Gaussian blur and an up-to-~20 px noise displacement, and both get magnified along with the image.
- **Washed out.** Two cream layers sit on top (the baked 0.55 fade plus the runtime wash), which flattens contrast.

## Goals

- **Crisp at the sizes people actually see.** No visible blur or smear, and no image stretched more than about 1.2×.
- **Motion that follows the scroll.** The backdrop pans **vertically**, like a hanging scroll (立轴) read top to bottom. Sky and birds sit behind the hero, the peaks mid-page, and the lake reflections at the footer.
- **Phones see the landscape, not a magnified pine.** The phone view still reads as sky, then mountains, then water.

## Non-goals

- New artwork, extending the painting, or a different painting.
- Changing the wash's role. Text legibility over the backdrop stays at least as good as now.

## Anti-goals

- **Performance regressions.** No live `filter`/`backdrop-filter` on the backdrop, no extra full-screen layers, and no scroll JS.
- **Bigger phone LCP.** The phone LCP must stay within DESIGN.md's budget.

## Approaches considered

1. **Plain vertical pan on a sharp re-bake.** **Picked.** It fixes both problems with no new artwork and the same compositor-only cost as today's drift.
2. **A taller, AI-extended painting.** This would allow more travel without zoom. Rejected: it means generated artwork with visible seams, on top of a source whose license is already unrecorded.
3. **Layered depth.** The painting would be split into planes moving at different speeds. Rejected: it needs hand masking and stacks full-screen layers under every glass card's backdrop blur, which risks the phone performance budget.

## Design

### Bake (`scripts/bake-background.py`)
- **Inputs and outputs:**
  - **Source:** stays `assets/background-source.jpg` (4032×2688).
  - **Desktop file:** a re-bake at the full 4032 px width. This file is the one any non-phone screen gets.
  - **Phone file:** a new portrait strip cut from the source, about 1:2.6 (roughly 1030×2688). It is centred near the left peaks and birds, so it runs sky → peak → lake with the shore trees at the bottom.
- **Effects:**
  - **No displacement and no blur.** Both are removed.
  - **Lighter fade.** It goes from 0.55 to about 0.7 (my call), checked against legibility as described under Verification.
  - **Colour lift:** the slight colour boost stays.

### Pan
- **CSS:** `handscrollDrift`, the horizontal keyframe on `.handscroll-drift`, becomes a vertical pan on the same scroll timeline (`scroll(root block)`), inside the same `@supports` and `prefers-reduced-motion: no-preference` gates.
- **Painting layer:** `BackdropPainting` becomes full width and taller than the viewport by the travel distance. It translates upward by that distance across the page's scroll range.
- **Travel:**
  - **Desktop: 25% of the viewport height.** The 125%-tall box makes `object-cover` scale by height and crop the sides.
  - **Phones: 15%** (my call). This keeps the strip's stretch at about 1.1× on 3× screens.
  - **Unit:** use `lvh`, so the mobile URL bar collapsing doesn't make the layer jump.
- **Phone vs desktop:** art direction picks the file through `<picture>`, with `getImageProps` for both sources. Phone means a portrait screen narrower than 768 px.
- **Still state:** without scroll timelines or under reduced motion, the backdrop shows the starting position, still.
- **Lantern:** it keeps rendering `BackdropPainting`, so it inherits the new box and timeline and stays registered.

### Docs
- **DESIGN.md, Background System:**
  - Describe the vertical pan in place of the horizontal drift.
  - Describe the two baked files.
  - Correct the artwork note: the source is a modern digital ink-landscape illustration, not Huang Gongwang's *Dwelling in the Fuchun Mountains*. Its origin and license aren't recorded.

## Verification

- **Sharpness:** compare screenshots at phone (412×823 @1.75x and 390×844 @3x) and desktop (1440×900 @2x) against the current state. Check the top, middle and bottom of the page.
- **Legibility:** check text that sits directly on the backdrop, not on cards (hero, chapter titles, footer), with the lighter fade. If any reads worse than today, pull the fade back toward 0.55.
- **Performance:** run the perf harness (`scripts/perf/measure.mjs`). Phone LCP must stay within budget, since the new files are larger than the blurred ones and the optimizer serves resized variants.

## Left to the builder

- **Exact strip crop and fade value**, within the ranges above.
- **JPEG quality**, so long as the files stay reasonable once the optimizer resizes them.
- **The phone breakpoint's exact media query.**

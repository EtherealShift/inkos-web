# InkOS Web Design System

## Direction

**纸页空间 / Paper Edition** is a reading-first visual world built around a physical metaphor: the homepage is an open book, the fold is navigation, paper layers are content depth, and binding stitches mark continuity. It replaces the previous dark particle field completely. The page should feel like opening a well-edited journal, not entering a dashboard or a game scene.

The opening viewport uses a lazy-loaded Three.js WebGL scene to render a warm paper book with layered pages, dark green covers, a terracotta bookmark, exposed thread binding, page rules, and a subtle page lift. The scene sits behind the editorial headline and never carries essential copy.

## Palette

- `--ink-950`: `#f3eee4` — paper ground
- `--ink-900`: `#f7f2e9` — clean page surface
- `--ink-850`: `#e8dfd1` — aged paper / secondary surface
- `--ink-800`: `#d6c9b9` — page edge shadow
- `--paper`: `#1e2a28` — ink text and dark cover
- `--paper-dim`: `#596761` — supporting type
- `--paper-muted`: `#7b8179` — metadata
- `--mint`: `#c86c4e` — terracotta stamp, action and bookmark
- `--mint-dark`: `#92614f` — quiet index marks
- `--periwinkle`: `#66738e` — restrained editorial blue
- `--line`: `rgba(30, 42, 40, .18)` — graphite hairlines

## Type

IBM Plex Sans carries display and body copy. IBM Plex Mono is reserved for folios, metadata, labels, and data-like controls. Display copy uses a compact editorial scale; body copy stays within a readable measure. The Chinese headline “把时间 / 折进一页纸。” is the first viewport thesis.

## 3D grammar

- `BookStage.vue` creates a two-page open book with stacked paper layers and dark covers.
- Exposed binding uses a curved tube geometry with terracotta thread material.
- A bookmark and circular seal provide recognizable physical details without becoming decoration-only UI.
- Pointer movement changes the book’s yaw, pitch, and camera position; the right page lifts subtly over time.
- WebGL uses low-power rendering, device-pixel ratio capped at 1.5, and a CSS fallback if context creation fails.
- The renderer is dynamically imported so the basic route entry does not block on Three.js.

## Components and interaction

- `SplitReveal.vue` reveals the editorial headline character by character.
- `MagneticButton.vue` adds restrained cursor attraction and a paper-like highlight sweep to primary actions.
- `SpotlightCard.vue` gives the featured article a pointer-following light and shallow tilt.
- Hairline rules, folio labels, page corners, and the open-spread readout replace the old grid and particle status language.

## Responsive behavior

Desktop gives the book room on the right side of the first spread while the headline anchors left. At 780px and below, the index and corner marks hide, the book remains visible as a cropped spatial object, title scale decreases, and the actions remain thumb-sized. Content cards, archive rows, detail pages, and the console use the same paper/ink palette.

## Accessibility and performance

The WebGL scene is `aria-hidden` and never contains product information. Every route keeps semantic headings and labeled controls. `prefers-reduced-motion` stops the animation loop and renders a stable book pose. The book is decorative; the headline and article links remain usable if WebGL fails or JavaScript animation is reduced.

# DESIGN.md: Daylight Threshold (Frutiger Aero × Liminal Architecture × AI Engineering)

## Identity & Character
- **Owner:** Hansel Valent Evanthe (`@Hansel-vlnt`), AI Engineer, Universitas Negeri Medan (UNIMED).
- **Visual Language:** Web 2.0 Optical Gloss & Frutiger Aero paired with quiet, sunlit **Liminal Space Architecture**: *Poolcore / Dream Pools*, *Helvetica Aqua Aero*, *Kenopsia*, and *CDG Terminal 1* wayfinding signage.
- **Voice & Copy Philosophy:** *Less, but better*. Concise English with grounded CS / AI engineering terms, free of corporate filler.

## Typography Trio
- **Display Serif (`--font-display`):** `Newsreader` (optical size `6..72`, weight `500`) for `<h1>`, section headings, and dialog titles.
- **Interface & Body Sans (`--font-sans`):** `Fira Sans` (weights `400` to `700`), humanist lineage echoing Adrian Frutiger's open-aperture legibility.
- **Metadata & Signage Mono (`--font-mono`):** `IBM Plex Mono` (weights `400` to `600`) for coordinates, live WIB time, archive codes (`EXP-01` to `EXP-04`), chips, and SVG labels.

## Mobile Performance Discipline
- **Self-hosted avatar & responsive WebP vistas:** `public/images/avatar.webp` (9.1 KB) with `avatar.jpg` fallback, avoiding external MIME-mismatch or hotlink failures; single active `<img srcset>` for room vistas (`-sm.webp` 680w / `.webp` 1200w) so mobile fetches ~35 KB on initial paint.
- **Static ambient chrome on touch devices:** `Lenis`, `backdrop-filter`, `mix-blend-mode`, rising bubbles, and continuous background keyframes are enabled only on desktop fine-pointer devices (`(min-width: 769px) and (hover: hover) and (pointer: fine)`).
- **Zero live API flakiness:** Static public repository count (`34 repos`) avoids rate-limit console errors on page load.

## Three Atmospheric Color Systems (WCAG AA Verified)
1. **Atrium (Default):** Cobalt `#035388`, Emerald `#157A3C`, sky canvas `#D8EFFE` → `#E2F5EA`.
2. **Poolrooms:** Aqua-slate `#0B5A6F`, Ceramic Teal `#0D6861`, cyan canvas `#D4EFF3` → `#D8F0F2`.
3. **Solarium:** Slate-teal `#245263`, Conservatory Green `#175C39`, travertine canvas `#EFE7D4` → `#DFEADD`.

## Accessibility & Verification
- **Native Dialogs:** Exactly 2 `<dialog closedby="any">` modals (`#mobile-nav-dialog` and `#blueprint-dialog`).
- **Typographic Hygiene:** Zero em-dash (`\u2014`) characters in rendered HTML.

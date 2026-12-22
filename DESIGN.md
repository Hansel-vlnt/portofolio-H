# DESIGN.md: Daylight Threshold (Frutiger Aero × Liminal Architecture × AI Engineering)

## Identity & Character
- **Owner:** Hansel Valent Evanthe (`@Hansel-vlnt`), AI Engineer, Universitas Negeri Medan (UNIMED).
- **Visual Language:** Web 2.0 Optical Gloss & Frutiger Aero paired with quiet, sunlit **Liminal Space Architecture**: *Poolcore / Dream Pools*, *Helvetica Aqua Aero*, *Kenopsia*, and *CDG Terminal 1* wayfinding signage.
- **Voice & Copy Philosophy:** *Less, but better* (Dieter Rams / editorial restraint). Plain, human Indonesian without buzzwords, filler slogans, or textbook phrasing.

## Typography Trio
- **Display Serif (`--font-display`):** `Newsreader` (optical size `6..72`, weight `500`) for `<h1>`, section headings, and dialog titles. Brings quiet architectural gravity and human warmth.
- **Interface & Body Sans (`--font-sans`):** `Fira Sans` (weights `400` to `700`). Open humanist apertures rooted in Adrian Frutiger's legibility principles.
- **Metadata & Signage Mono (`--font-mono`):** `IBM Plex Mono` (weights `400` to `600`). Used strictly for coordinates, live WIB time, archive codes (`EXP-01` to `EXP-04`), and technical chips.

## Niche Liminal References Applied
1. **Poolcore & Dream Pools (Jared Pike):** Glossy white ceramic arches, shallow cyan water, diffused skylight beams, and slow caustic reflections (`public/images/poolroom-stage.jpg`).
2. **Helvetica Aqua Aero (CARI):** Aquatic translucency, split-horizon specular gel buttons, and optical dew orbs.
3. **Non-Places & Terminal Signage (Marc Augé / CDG Terminal 1):** Short monospace markers (`00 / AI Engineer` to `04 / Kontak`), Medan coordinates (`3.5952° N, 98.6722° E`), and a quiet live WIB clock.
4. **Intentional Threshold Void (Salk Institute / Dreamcore Archive):** Framed panoramic vistas and an interactive 3-room switcher (`Atrium`, `Poolrooms`, `Solarium`).

## Three Atmospheric Color Systems (WCAG AA Verified)
1. **Atrium (Default):** Cobalt `#035388`, Emerald `#157A3C`, sky canvas `#D8EFFE` → `#E2F5EA`.
2. **Poolrooms:** Aqua-slate `#0B5A6F`, Ceramic Teal `#0D6861`, cyan canvas `#D4EFF3` → `#D8F0F2`.
3. **Solarium:** Slate-teal `#245263`, Conservatory Green `#175C39`, travertine canvas `#EFE7D4` → `#DFEADD`.

## Performance & Accessibility Caps
- **Backdrop Blur Cap (Max 2 Elements):** `.aero-dock-header` and `.aero-hero-bezel`.
- **Compositor-Only Motion:** `translate`, `scale`, `opacity`; respects `prefers-reduced-motion` and the `Jeda / Putar` toggle.
- **Native Dialogs:** Exactly 2 `<dialog closedby="any">` modals (`#mobile-nav-dialog` and `#blueprint-dialog`).
- **Typographic Hygiene:** Zero em-dash (`\u2014`) characters in rendered HTML.

# DESIGN.md: Daylight Threshold (Frutiger Aero × Liminal Architecture × AI Engineering)

## Identity & Character
- **Owner:** Hansel Valent Evanthe (`@Hansel-vlnt`), AI Engineer at Universitas Negeri Medan (UNIMED).
- **Visual Language:** Web 2.0 Optical Gloss & Frutiger Aero (2006 to 2011 Daylight Techno-Naturalism) layered with serene, non-horror **Liminal Space Architecture**: *Poolcore / Dream Pools*, *Helvetica Aqua Aero*, *Kenopsia*, and *CDG Terminal 1* wayfinding signage.
- **Core Philosophy:** Calm, sunlit thresholds where empty digital rooms frame concrete AI engineering work. No horror tropes, no heavy WebGL, no pulsing biscuit badges, no gradient keyword fills.

## Niche Liminal References Applied
1. **Poolcore & Dream Pools (Jared Pike):** Glossy white ceramic arches, shallow cyan water, diffused skylight beams, and slow caustic reflections (`public/images/poolroom-stage.jpg` + `.aperture-caustic-wave`).
2. **Helvetica Aqua Aero (CARI):** Midpoint between Y2K aquatic translucency and Frutiger Aero split-horizon specular gel buttons and optical dew orbs.
3. **Non-Places & Terminal Signage (Marc Augé / CDG Terminal 1 by Paul Andreu & Adrian Frutiger):** Monospace threshold markers (`00 / THRESHOLD`, `01 / ARCHIVE`, `02 / SPECIFICATION`, `03 / HORIZON`), Medan coordinates (`3.5952° N, 98.6722° E`), and a quiet live WIB clock.
4. **Intentional Threshold Void (Salk Institute by Louis Kahn & Luis Barragán):** Framed panoramic skybridge water channel leading straight toward an open horizon (`public/images/atrium-hero.jpg`).
5. **Atmospheric State Switcher (inspired by The Dreamcore Archive):** Interactive 3-state room toggle (`Atrium 15:00`, `Poolrooms`, `Solarium`) altering CSS custom properties, ambient aurora hues, aperture window photography, and horizon water bands.

## Three Atmospheric Color Systems (WCAG AA Verified)
1. **Atrium 15:00 (Default):**
   - Primary Ink `#091E36` · Secondary Ink `#23415F`
   - Deep Cobalt `#035388` / `#0768A6` · Botanical Emerald CTA `#157A3C` / `#116932`
   - Daylight Sky Canvas `#D8EFFE` → `#EEF8FF` → `#E2F5EA`
2. **Poolrooms:**
   - Primary Ink `#072630` · Secondary Ink `#1E4B59`
   - Deep Aqua-Slate `#0B5A6F` / `#0E6F88` · Ceramic Teal CTA `#0D6861` / `#0A5852`
   - Chlorine-Aqua Canvas `#D4EFF3` → `#EDF9FB` → `#D8F0F2`
3. **Solarium:**
   - Primary Ink `#1C241B` · Secondary Ink `#3F4B3D`
   - Slate-Teal `#245263` · Conservatory Green CTA `#175C39` / `#134D2F`
   - Warm Travertine Ivory Canvas `#EFE7D4` → `#F7F4EB` → `#DFEADD`

## Typography
- **Display & Interface Sans:** `'Plus Jakarta Sans', 'Segoe UI', Frutiger, Calibri, sans-serif`
- **Technical Metadata & Wayfinding Mono:** `'JetBrains Mono', Consolas, monospace`

## Performance & Accessibility Caps
- **Backdrop Blur Cap (Max 2 Elements):** Applied strictly to `.aero-dock-header` and `.aero-hero-bezel`.
- **Compositor-Only Ambient Motion:** `translate`, `scale`, `opacity` only; respects `prefers-reduced-motion` and the `Jeda Latar / Putar Latar` toggle.
- **Native Dialogs:** Exactly 2 `<dialog closedby="any">` modals (`#mobile-nav-dialog` and `#blueprint-dialog`).
- **Typographic Hygiene:** Zero em-dash (`\u2014`) characters in rendered HTML.

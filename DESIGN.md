# DESIGN.md: The Endless Basin (3D Liminal Poolroom x AI Engineering)

## Identity & Character
- **Owner:** Hansel Valent Evanthe (`@Hansel-vlnt`), AI Engineer, Universitas Negeri Medan (UNIMED).
- **Spatial Concept:** *The Endless Basin*: an interactive infinite 3D white-tiled liminal poolroom receding into deep teal-black darkness (`#02070A`).
- **Withhold & Reveal:** Personal info is withheld at `00.0 m`. Visitors first experience the quiet vaulted ceramic corridor, calm rippling water, and three interactive repository alcoves before arriving at the Deep End identity reveal (`42.0 m`).
- **Voice & Copy Philosophy:** *Less, but better*. Concise English with grounded CS / AI systems terminology and zero filler.

## Typography Trio
- **Display Serif (`--font-display`):** `Newsreader` (optical size `6..72`, weight `500`) for alcove titles, Deep End heading, and dialog headers.
- **Interface & Body Sans (`--font-sans`):** `Fira Sans` (weights `400` to `600`) for clear reading at small dark-mode sizes.
- **Metadata & Telemetry Mono (`--font-mono`):** `IBM Plex Mono` (weights `400` to `600`) for depth telemetry (`00.0 m` to `42.0 m`), coordinates, live WIB clock, archive codes (`EXP-01` to `EXP-03`), and simulator traces.

## Dark-to-Aqua Contrast System (WCAG AAA Verified)
- **Void Abyss (`--abyss`):** `#02070A`
- **Dark Ceramic Glass (`--surface-glass`):** `rgba(6, 20, 26, 0.90)`
- **Elevated Surface (`--surface-elevated`):** `#0B232C`
- **Primary Ink (`--ink-primary`):** `#EAF6F8` (`18.35:1` on `#02070A`)
- **Secondary Ink (`--ink-secondary`):** `#A8CBD4` (`10.83:1`)
- **Aqua Accent (`--accent-aqua`):** `#7CE0EC` (`13.24:1`)
- **CTA Button Ink (`--accent-ink`):** `#05141B` (`12.23:1` on `#7CE0EC`)

## Real-Time 3D Runtime (Current Live)
- **Procedural Geometry + GLSL (`src/scene/`):** Built directly on `OGL` (`~24 KB` gzipped client engine) with zero heavy 3D framework overhead and zero runtime texture downloads. Eleven modular vaulted bays recycle seamlessly ahead of the camera while exponential fog (`FogExp2`) absorbs the horizon into `#02070A`.
- **Mobile GPU & Fallback Safety:** Adaptive DPR governor (`1.25` -> `0.85` on touch devices), `visibilitychange` loop pause, `prefers-reduced-motion` and no-WebGL static fallback (`public/images/poolroom-stage.webp`), and self-hosted avatar (`public/images/avatar.webp` + `avatar.jpg`).
- **Opt-In Spatial Audio (`src/scene/audio.ts`):** Pure Web Audio API filtered pink-noise pool bed, procedural tiled-hall reverb impulse, and tap-to-ripple water droplet synthesis; starts strictly muted until user click.

## Planned 3D Upgrade (Blender Cycles + Three.js, Staged)
- **Scripts Staged (Not Yet Run):** `scripts/generate-tile-pbr.mjs` (seamless `1024x1024` ceramic PBR maps) and `blender/build_poolroom.py` (6.0 m modular vaulted bay with beveled arches, bullnose coping, stainless-steel pool ladders, recessed skylight mullions, bulkhead sconces, Cycles GI bake onto `UVMap_LM`, and `poolroom-bay.glb` export).
- **Planned Runtime:** Migrate `src/scene/` from `OGL` to `Three.js` with `GLTFLoader`, half-resolution adaptive planar mirror water reflections, `ACESFilmicToneMapping`, and desktop-only selective `UnrealBloomPass` (bypassed on touch/mobile).
- **Asset Budget Defaults:** `1024x1024` ceramic PBR maps and baked GI lightmap compressed to WebP to keep mobile load times tight.

## Strict Repository Scope (Non-CV Interactive Systems)
1. **EXP-01 `Bludai`** (`9.3 m`): Hierarchical LangGraph multi-agent runtime with live DAG `Send()` fan-out and 3-color DFS cycle validation simulator.
2. **EXP-02 `ag-mcp-local-llm`** (`21.3 m`): MCP stdio -> async `httpx` -> local Ollama (`:11434`) offload path simulator comparing `0` cloud tokens against direct cloud baseline.
3. **EXP-03 `gemini-app-mcp`** (`33.3 m`): Bidirectional Windows UIA (`Gemini.exe`) + `handoff/ledger.json` protocol stepper.

## Accessibility & Verification
- **Native Dialogs:** Exactly 2 `<dialog closedby="any">` modals (`#alcove-drawer` and `#index-dialog`), with top-right `Index` accessible on frame 0.
- **Automated Gate:** `scripts/verify-portfolio.mjs` verifies zero em-dashes (`\u2014`), valid anchors, exact 2 modals, strict inclusion of the 3 non-CV repositories, and exclusion of CV/archived repositories.

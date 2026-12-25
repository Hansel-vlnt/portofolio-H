# The Endless Basin · Hansel Valent Evanthe (`portofolio-H`)

Interactive 3D liminal poolroom portfolio for **Hansel Valent Evanthe** ([@Hansel-vlnt](https://github.com/Hansel-vlnt), AI Engineer, Universitas Negeri Medan).

Instead of leading with a static bio wall, visitors enter an infinite vaulted ceramic pool corridor receding into deep teal-black darkness (`#02070A`). Scrolling moves along the shallow water past three interactive architecture portals (`Bludai`, `ag-mcp-local-llm`, `gemini-app-mcp`) before revealing identity and contact details at the Deep End (`42.0 m`).

## Technical Architecture
- **Astro 5 + Tailwind CSS v4**: Static output with minimal client hydration and WCAG AAA dark-to-aqua tokens.
- **OGL + Custom GLSL Shaders (`src/scene/`)**: Procedural vaulted ceramic bays with baked vertex AO, distance-filtered tile grout, rippling cyan water with interactive tap-to-ripple rings, volumetric skylight glows, and infinite bay recycling into `FogExp2` darkness.
- **Interactive CS Simulators (`src/components/RepoSimulators.ts`)**: Live client-side architecture sandboxes inside `#alcove-drawer` for Bludai DAG cycle validation, `ag-mcp-local-llm` MCP offload paths, and `gemini-app-mcp` Windows UIA ledger synchronization.
- **Pure Web Audio Soundscape (`src/scene/audio.ts`)**: Zero-asset opt-in ambient water bed, tiled-hall impulse reverb, and water-droplet ripple pings.
- **Accessible Native Platform**: Top-corner `Index` escape hatch on frame 0, static fallback for `prefers-reduced-motion` / no-WebGL environments, and `<dialog closedby="any">` modals.

## Local Development

```bash
npm install
npm run dev
```

Type check, production build, and portfolio integrity verification:

```bash
npm run check
npm run build
node scripts/verify-portfolio.mjs
```

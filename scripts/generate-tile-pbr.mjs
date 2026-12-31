import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SIZE = 1024;
const TILES = 4; // 4x4 grid per 0.96 m tile repeat (each porcelain square = 0.24 m)
const GROUT = 0.036;
const BEVEL = 0.085;

const blenderTexDir = path.resolve('blender/textures');
const publicModelsDir = path.resolve('public/models');
fs.mkdirSync(blenderTexDir, { recursive: true });
fs.mkdirSync(publicModelsDir, { recursive: true });

function hash21(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// Smooth periodic value noise for subtle porcelain glaze waviness and grout grain.
function tileableNoise(u, v, period) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % period) + period) % period;
  const y0 = ((iy % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const n00 = hash21(x0, y0);
  const n10 = hash21(x1, y0);
  const n01 = hash21(x0, y1);
  const n11 = hash21(x1, y1);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const height = new Float32Array(SIZE * SIZE);
const albedo = new Uint8Array(SIZE * SIZE * 3);
const rough = new Uint8Array(SIZE * SIZE);

for (let py = 0; py < SIZE; py++) {
  const v = (py + 0.5) / SIZE;
  const ty = Math.floor(v * TILES);
  const fy = v * TILES - ty;

  for (let px = 0; px < SIZE; px++) {
    const u = (px + 0.5) / SIZE;
    const tx = Math.floor(u * TILES);
    const fx = u * TILES - tx;

    const edgeDist = Math.min(fx, 1 - fx, fy, 1 - fy);
    const tileMask = smoothstep(GROUT - 0.006, GROUT + 0.008, edgeDist);
    const pillow = smoothstep(GROUT, GROUT + BEVEL, edgeDist);

    const glazeWave =
      (tileableNoise(u, v, 8) - 0.5) * 0.035 +
      (tileableNoise(u, v, 24) - 0.5) * 0.015;
    const groutGrain = tileableNoise(u, v, 64);

    // Subtle per-tile kiln variation so repeated arches never look sterile.
    const tileRand = hash21(tx + 3.1, ty + 7.9);
    const microSpeck = (hash21(px * 0.37, py * 0.53) - 0.5) * 0.01;

    const idx = py * SIZE + px;
    const hVal = tileMask * (0.38 + 0.56 * Math.pow(pillow, 0.72) + glazeWave) + (1 - tileMask) * (0.04 + groutGrain * 0.08);
    height[idx] = Math.max(0, Math.min(1, hVal));

    // Slightly cooler bone-white ceramic face vs seafoam-grey recessed grout.
    const tileR = (224 + tileRand * 24 + (pillow - 0.5) * 10 + microSpeck * 255);
    const tileG = (238 + tileRand * 14 + (pillow - 0.5) * 8 + microSpeck * 255);
    const tileB = (242 + tileRand * 11 + (pillow - 0.5) * 6 + microSpeck * 255);

    const groutR = 114 + groutGrain * 26;
    const groutG = 144 + groutGrain * 24;
    const groutB = 152 + groutGrain * 22;

    const o = idx * 3;
    albedo[o] = Math.max(0, Math.min(255, Math.round(groutR + (tileR - groutR) * tileMask)));
    albedo[o + 1] = Math.max(0, Math.min(255, Math.round(groutG + (tileG - groutG) * tileMask)));
    albedo[o + 2] = Math.max(0, Math.min(255, Math.round(groutB + (tileB - groutB) * tileMask)));

    // Glossy ceramic glaze (0.11-0.21) vs matte mineral grout (0.80-0.92).
    const rTile = 0.12 + tileRand * 0.06 + (1 - pillow) * 0.04 + Math.abs(glazeWave) * 0.5;
    const rGrout = 0.82 + groutGrain * 0.1;
    const rVal = rGrout + (rTile - rGrout) * tileMask;
    rough[idx] = Math.max(0, Math.min(255, Math.round(rVal * 255)));
  }
}

// Derive seamless OpenGL tangent-space normal map from the tile heightfield.
const normal = new Uint8Array(SIZE * SIZE * 3);
const strength = 5.2;
for (let py = 0; py < SIZE; py++) {
  const ym = (py - 1 + SIZE) % SIZE;
  const yp = (py + 1) % SIZE;
  for (let px = 0; px < SIZE; px++) {
    const xm = (px - 1 + SIZE) % SIZE;
    const xp = (px + 1) % SIZE;

    const tl = height[ym * SIZE + xm];
    const tc = height[ym * SIZE + px];
    const tr = height[ym * SIZE + xp];
    const ml = height[py * SIZE + xm];
    const mr = height[py * SIZE + xp];
    const bl = height[yp * SIZE + xm];
    const bc = height[yp * SIZE + px];
    const br = height[yp * SIZE + xp];

    const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
    const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
    // Flip Y for OpenGL tangent space (+Y points upward in UV space).
    const nx = -dx;
    const ny = dy;
    const nz = 1.0;
    const invLen = 1 / Math.hypot(nx, ny, nz);

    const o = (py * SIZE + px) * 3;
    normal[o] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
    normal[o + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
    normal[o + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
  }
}

async function savePair(buf, channels, name) {
  const img = sharp(buf, { raw: { width: SIZE, height: SIZE, channels } });
  await img.clone().png({ compressionLevel: 9 }).toFile(path.join(blenderTexDir, `${name}.png`));
  const webpOpts =
    name === 'tile-normal'
      ? { quality: 92, smartSubsample: false }
      : { quality: 88 };
  await img.clone().webp(webpOpts).toFile(path.join(publicModelsDir, `${name}.webp`));
}

await savePair(albedo, 3, 'tile-albedo');
await savePair(normal, 3, 'tile-normal');
await savePair(rough, 1, 'tile-roughness');

const sizes = ['tile-albedo.webp', 'tile-normal.webp', 'tile-roughness.webp'].map((f) => ({
  file: f,
  kb: (fs.statSync(path.join(publicModelsDir, f)).size / 1024).toFixed(1),
}));
console.log('Generated ceramic PBR maps:', sizes);

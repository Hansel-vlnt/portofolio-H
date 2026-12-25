export const TILE_VERTEX = /* glsl */ `
precision highp float;

attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
attribute float ao;

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
varying float vAo;
varying float vViewDist;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vec4 viewPos = viewMatrix * worldPos;
  vWorldPos = worldPos.xyz;
  vNormal = normal;
  vUv = uv;
  vAo = ao;
  vViewDist = length(viewPos.xyz);
  gl_Position = projectionMatrix * viewPos;
}
`;

export const TILE_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uFogDensity;
uniform float uDepthDarken;
uniform vec3 uFogColor;
uniform vec3 uCameraPos;
uniform vec3 uPortal0;
uniform vec3 uPortal1;
uniform vec3 uPortal2;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
varying float vAo;
varying float vViewDist;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float caustics(vec2 p, float t) {
  vec2 a = p * 2.1 + vec2(t * 0.28, -t * 0.22);
  vec2 b = p * 2.9 - vec2(t * 0.21, t * 0.31);
  float w1 = sin(a.x + sin(a.y * 1.3 + t * 0.4));
  float w2 = sin(b.y + cos(b.x * 1.4 - t * 0.35));
  float c = pow(clamp(0.5 + 0.25 * (w1 + w2), 0.0, 1.0), 3.0);
  return c;
}

void main() {
  // Distance-filtered ceramic square tile grid (eliminates far-corridor moire)
  vec2 tileId = floor(vUv);
  vec2 cell = fract(vUv);
  float distEdge = min(min(cell.x, 1.0 - cell.x), min(cell.y, 1.0 - cell.y));
  float aa = clamp(0.015 + vViewDist * 0.0085, 0.015, 0.34);
  float grout = smoothstep(0.032, 0.032 + aa, distEdge);
  float farGroutFade = smoothstep(22.0, 6.5, vViewDist);
  grout = mix(1.0, grout, farGroutFade);

  // Crisp white porcelain tile tone + subtle per-tile variance
  float rnd = hash21(tileId);
  float bevel = smoothstep(0.03, 0.16, distEdge);
  vec3 ceramicBase = mix(vec3(0.88, 0.95, 0.96), vec3(0.96, 0.99, 1.0), rnd);
  vec3 groutColor = vec3(0.58, 0.72, 0.76);
  vec3 albedo = mix(groutColor, ceramicBase * (0.94 + 0.06 * bevel), grout);

  // Wet-line darkening right above water level (y in [0.0, 0.34])
  float wetMask = 1.0 - smoothstep(0.0, 0.34, max(vWorldPos.y, 0.0));
  albedo *= mix(1.0, 0.82, wetMask);

  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  // Periodic skylight pools aligned to each 6m bay center (z mod 6 == 3.3)
  float bayPhase = mod(-vWorldPos.z, 6.0);
  float skySlot = exp(-pow((bayPhase - 3.3) * 0.62, 2.0));

  // Crisp bright porcelain foreground fading progressively into deep darkness ahead
  float forwardDecay = exp(-max(0.0, vViewDist - 1.2) * 0.062);
  float worldSkylight = clamp(uDepthDarken * (0.62 + 0.38 * exp(-max(0.0, -vWorldPos.z) * 0.018)), 0.26, 1.0);
  float lightBudget = worldSkylight * (0.38 + 0.78 * forwardDecay);

  // Overhead diffused skylight + cool aqua water bounce from below
  float topDiff = clamp(dot(N, normalize(vec3(0.0, 1.0, 0.18))) * 0.5 + 0.5, 0.0, 1.0);
  float wallCatch = clamp(1.0 - abs(N.y), 0.0, 1.0);
  float waterBounce = clamp(-N.y * 0.5 + 0.5, 0.0, 1.0) * 0.32;

  vec3 skyTint = mix(vec3(0.32, 0.60, 0.68), vec3(0.94, 0.99, 1.0), clamp(lightBudget, 0.0, 1.0));
  vec3 bounceTint = vec3(0.28, 0.72, 0.80);

  vec3 lighting = skyTint * (0.34 + 0.76 * topDiff * (0.56 + 0.58 * skySlot)) * lightBudget;
  lighting += bounceTint * (waterBounce + wallCatch * 0.22 * skySlot) * lightBudget;

  // Glossy ceramic specular highlight from overhead skylight
  vec3 H = normalize(normalize(vec3(0.0, 1.0, 0.2)) + V);
  float spec = pow(max(dot(N, H), 0.0), mix(24.0, 56.0, wetMask)) * (0.16 + 0.24 * wetMask) * skySlot * lightBudget;

  // Localized glowing aqua portal light bleeding onto alcove tiles
  vec3 portalLight = vec3(0.0);
  vec3 portalColor = vec3(0.45, 0.90, 0.96);
  for (int i = 0; i < 3; i++) {
    vec3 pPos = (i == 0) ? uPortal0 : ((i == 1) ? uPortal1 : uPortal2);
    vec3 toP = pPos - vWorldPos;
    float d = length(toP);
    float atten = 1.0 / (1.0 + 0.24 * d * d);
    float ndl = max(dot(N, normalize(toP)), 0.0);
    portalLight += portalColor * (0.20 + 0.80 * ndl) * atten * 1.05;
  }

  vec3 color = albedo * (lighting * vAo + portalLight) + vec3(spec);

  // Submerged basin floor & steps: aqua Beer-Lambert absorption + animated caustics
  if (vWorldPos.y < 0.01) {
    float subDepth = clamp(-vWorldPos.y, 0.0, 1.0);
    float c = caustics(vWorldPos.xz * 0.95, uTime);
    vec3 shallowTint = mix(vec3(0.66, 0.94, 0.96), vec3(0.16, 0.54, 0.62), subDepth);
    color = color * shallowTint + vec3(0.32, 0.78, 0.86) * c * (0.40 * lightBudget + 0.14) * (1.0 - subDepth * 0.45);
  }

  // Exponential-squared abyssal fog fading seamlessly into darkness ahead
  float fogAmt = 1.0 - exp(-pow(vViewDist * uFogDensity, 2.0));
  color = mix(color, uFogColor, clamp(fogAmt, 0.0, 1.0));

  gl_FragColor = vec4(color, 1.0);
}
`;

export const SKYLIGHT_VERTEX = /* glsl */ `
precision highp float;

attribute vec3 position;
attribute vec2 uv;

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

varying vec3 vWorldPos;
varying vec2 vUv;
varying float vViewDist;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vec4 viewPos = viewMatrix * worldPos;
  vWorldPos = worldPos.xyz;
  vUv = uv;
  vViewDist = length(viewPos.xyz);
  gl_Position = projectionMatrix * viewPos;
}
`;

export const SKYLIGHT_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uFogDensity;
uniform float uDepthDarken;
uniform vec3 uFogColor;

varying vec3 vWorldPos;
varying vec2 vUv;
varying float vViewDist;

void main() {
  // Subtle frosted skylight mullion crossbars
  float mullionX = smoothstep(0.025, 0.045, abs(vUv.x - 0.5));
  float mullionY = smoothstep(0.025, 0.045, abs(vUv.y - 0.5));
  float frame = mullionX * mullionY;

  float depthFade = clamp(uDepthDarken * exp(-max(0.0, -vWorldPos.z) * 0.032), 0.05, 1.0);
  vec3 skyCol = mix(vec3(0.16, 0.34, 0.40), vec3(0.92, 0.99, 1.0), depthFade);
  vec3 col = mix(skyCol * 0.62, skyCol, frame);

  float fogAmt = 1.0 - exp(-pow(vViewDist * uFogDensity, 2.0));
  col = mix(col, uFogColor, clamp(fogAmt, 0.0, 1.0));

  gl_FragColor = vec4(col, 1.0);
}
`;

export const WATER_VERTEX = /* glsl */ `
precision highp float;

attribute vec3 position;
attribute vec2 uv;

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

varying vec3 vWorldPos;
varying float vViewDist;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vec4 viewPos = viewMatrix * worldPos;
  vWorldPos = worldPos.xyz;
  vViewDist = length(viewPos.xyz);
  gl_Position = projectionMatrix * viewPos;
}
`;

export const WATER_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uFogDensity;
uniform float uDepthDarken;
uniform vec3 uFogColor;
uniform vec3 uCameraPos;
uniform vec3 uRipple; // xy = world xz, z = elapsed seconds since tap
uniform vec3 uPortal0;
uniform vec3 uPortal1;
uniform vec3 uPortal2;

varying vec3 vWorldPos;
varying float vViewDist;

void main() {
  vec2 p = vWorldPos.xz;

  // Dual drifting gentle pool ripples (analytic derivatives for mobile speed)
  float w1 = sin(p.x * 2.4 + uTime * 0.85) * cos(p.y * 1.9 - uTime * 0.7);
  float w2 = sin((p.x + p.y) * 3.1 - uTime * 1.05);
  float dx = cos(p.x * 2.4 + uTime * 0.85) * 0.045 + cos((p.x + p.y) * 3.1 - uTime * 1.05) * 0.028;
  float dz = -sin(p.y * 1.9 - uTime * 0.7) * 0.04 + cos((p.x + p.y) * 3.1 - uTime * 1.05) * 0.028;

  // Interactive tap concentric ripple impulse
  if (uRipple.z >= 0.0 && uRipple.z < 2.2) {
    vec2 diff = p - uRipple.xy;
    float rDist = length(diff);
    float ringPos = uRipple.z * 2.6;
    float env = exp(-abs(rDist - ringPos) * 2.4) * (1.0 - uRipple.z / 2.2);
    float wave = cos((rDist - ringPos) * 14.0) * env * 0.24;
    vec2 dir = diff / max(rDist, 0.001);
    dx += dir.x * wave;
    dz += dir.y * wave;
  }

  vec3 N = normalize(vec3(-dx, 1.0, -dz));
  vec3 V = normalize(uCameraPos - vWorldPos);
  float ndv = max(dot(N, V), 0.0);

  // Schlick Fresnel: translucent near feet, mirror-reflective down corridor
  float fresnel = 0.08 + 0.88 * pow(1.0 - ndv, 3.6);

  // Reflected periodic skylight bands shimmering along the water
  float reflZ = vWorldPos.z - (vWorldPos.y + 4.0) * V.z / max(abs(V.y), 0.12);
  float bayPhase = mod(-reflZ, 6.0);
  float skyBand = exp(-pow((bayPhase - 3.3) * 0.72, 2.0)) * smoothstep(2.8, 0.3, abs(vWorldPos.x));
  float forwardDecay = exp(-max(0.0, vViewDist - 1.0) * 0.062);

  vec3 deepWater = vec3(0.04, 0.16, 0.20);
  vec3 shallowWater = vec3(0.24, 0.68, 0.76);
  vec3 skyReflect = mix(vec3(0.14, 0.36, 0.42), vec3(0.84, 0.96, 0.98), uDepthDarken);

  vec3 baseCol = mix(shallowWater, deepWater, clamp(vViewDist * 0.038, 0.0, 1.0));
  vec3 reflCol = skyReflect * (0.28 + 0.95 * skyBand) * forwardDecay * uDepthDarken;

  // Specular shimmer on wave crests
  float sparkle = pow(max(dot(N, normalize(vec3(0.0, 0.85, 0.45) + V)), 0.0), 48.0) * 0.42 * skyBand * forwardDecay * uDepthDarken;

  // Soft aqua reflection streaks cast by the 3 alcove portals
  vec3 portalRefl = vec3(0.0);
  vec3 portalCol = vec3(0.48, 0.92, 0.96);
  for (int i = 0; i < 3; i++) {
    vec3 pp = (i == 0) ? uPortal0 : ((i == 1) ? uPortal1 : uPortal2);
    vec2 d2 = vWorldPos.xz - pp.xz;
    float streak = exp(-abs(d2.x) * 0.45 - abs(d2.y) * 0.32);
    portalRefl += portalCol * streak * (0.32 + 0.18 * (w1 + w2));
  }

  vec3 col = mix(baseCol, reflCol, fresnel) + portalRefl + vec3(sparkle);

  float fogAmt = 1.0 - exp(-pow(vViewDist * uFogDensity, 2.0));
  col = mix(col, uFogColor, clamp(fogAmt, 0.0, 1.0));

  // More transparent looking straight down near feet, opaque into the dark distance
  float alpha = clamp(mix(0.42, 0.96, max(fresnel, fogAmt)), 0.42, 0.98);

  gl_FragColor = vec4(col, alpha);
}
`;

export const PORTAL_VERTEX = /* glsl */ `
precision highp float;

attribute vec3 position;
attribute vec2 uv;

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

varying vec2 vUv;
varying float vViewDist;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vec4 viewPos = viewMatrix * worldPos;
  vUv = uv;
  vViewDist = length(viewPos.xyz);
  gl_Position = projectionMatrix * viewPos;
}
`;

export const PORTAL_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uFogDensity;
uniform float uHighlight;
uniform vec3 uFogColor;

varying vec2 vUv;
varying float vViewDist;

void main() {
  vec2 centered = abs(vUv - 0.5) * 2.0;
  float border = smoothstep(0.84, 0.98, max(centered.x, centered.y));
  float innerGlow = 1.0 - length((vUv - 0.5) * vec2(1.15, 1.35));
  float scan = 0.5 + 0.5 * sin(vUv.y * 28.0 - uTime * 1.4);

  vec3 glassDark = vec3(0.04, 0.16, 0.21);
  vec3 aquaEdge = vec3(0.49, 0.88, 0.93);
  vec3 col = mix(glassDark, aquaEdge * 0.52, clamp(innerGlow, 0.0, 1.0));
  col += aquaEdge * border * (0.65 + 0.35 * uHighlight);
  col += aquaEdge * scan * 0.05;

  float fogAmt = 1.0 - exp(-pow(vViewDist * uFogDensity * 0.88, 2.0));
  col = mix(col, uFogColor, clamp(fogAmt, 0.0, 1.0));

  gl_FragColor = vec4(col, 0.88);
}
`;

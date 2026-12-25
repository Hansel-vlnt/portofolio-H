import { Geometry, type OGLRenderingContext } from 'ogl';

export const BAY_LEN = 6.0;
export const HALF_W = 3.25;
export const FLOOR_Y = -0.88;
export const WATER_Y = 0.0;
export const SPRING_Y = 2.65;
export const TILE_SIZE = 0.24;

interface MeshBuilder {
  positions: number[];
  normals: number[];
  uvs: number[];
  aos: number[];
  indices: number[];
}

function createBuilder(): MeshBuilder {
  return {
    positions: [],
    normals: [],
    uvs: [],
    aos: [],
    indices: [],
  };
}

function pushQuad(
  b: MeshBuilder,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  n: [number, number, number],
  uv0: [number, number],
  uv1: [number, number],
  uv2: [number, number],
  uv3: [number, number],
  ao0: number,
  ao1: number,
  ao2: number,
  ao3: number
) {
  const base = b.positions.length / 3;
  b.positions.push(...p0, ...p1, ...p2, ...p3);
  b.normals.push(...n, ...n, ...n, ...n);
  b.uvs.push(...uv0, ...uv1, ...uv2, ...uv3);
  b.aos.push(ao0, ao1, ao2, ao3);
  b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function addPlaneX(
  b: MeshBuilder,
  x: number,
  yMin: number,
  yMax: number,
  zFront: number,
  zBack: number,
  nx: number,
  aoBottom: number,
  aoTop: number
) {
  const u0 = zFront / TILE_SIZE;
  const u1 = zBack / TILE_SIZE;
  const v0 = yMin / TILE_SIZE;
  const v1 = yMax / TILE_SIZE;
  if (nx > 0) {
    // Left wall facing +X
    pushQuad(
      b,
      [x, yMin, zFront],
      [x, yMin, zBack],
      [x, yMax, zBack],
      [x, yMax, zFront],
      [1, 0, 0],
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
      aoBottom,
      aoBottom,
      aoTop,
      aoTop
    );
  } else {
    // Right wall facing -X
    pushQuad(
      b,
      [x, yMin, zBack],
      [x, yMin, zFront],
      [x, yMax, zFront],
      [x, yMax, zBack],
      [-1, 0, 0],
      [u1, v0],
      [u0, v0],
      [u0, v1],
      [u1, v1],
      aoBottom,
      aoBottom,
      aoTop,
      aoTop
    );
  }
}

function addPlaneY(
  b: MeshBuilder,
  y: number,
  xMin: number,
  xMax: number,
  zFront: number,
  zBack: number,
  ny: number,
  aoLeft: number,
  aoRight: number
) {
  const u0 = xMin / TILE_SIZE;
  const u1 = xMax / TILE_SIZE;
  const v0 = zFront / TILE_SIZE;
  const v1 = zBack / TILE_SIZE;
  if (ny > 0) {
    pushQuad(
      b,
      [xMin, y, zFront],
      [xMax, y, zFront],
      [xMax, y, zBack],
      [xMin, y, zBack],
      [0, 1, 0],
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
      aoLeft,
      aoRight,
      aoRight,
      aoLeft
    );
  } else {
    pushQuad(
      b,
      [xMin, y, zBack],
      [xMax, y, zBack],
      [xMax, y, zFront],
      [xMin, y, zFront],
      [0, -1, 0],
      [u0, v1],
      [u1, v1],
      [u1, v0],
      [u0, v0],
      aoLeft,
      aoRight,
      aoRight,
      aoLeft
    );
  }
}

function addPlaneZ(
  b: MeshBuilder,
  z: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  nz: number,
  aoBottom: number,
  aoTop: number
) {
  const u0 = xMin / TILE_SIZE;
  const u1 = xMax / TILE_SIZE;
  const v0 = yMin / TILE_SIZE;
  const v1 = yMax / TILE_SIZE;
  if (nz > 0) {
    // Facing +Z (toward viewer)
    pushQuad(
      b,
      [xMin, yMin, z],
      [xMax, yMin, z],
      [xMax, yMax, z],
      [xMin, yMax, z],
      [0, 0, 1],
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
      aoBottom,
      aoBottom,
      aoTop,
      aoTop
    );
  } else {
    // Facing -Z (away from viewer)
    pushQuad(
      b,
      [xMax, yMin, z],
      [xMin, yMin, z],
      [xMin, yMax, z],
      [xMax, yMax, z],
      [0, 0, -1],
      [u1, v0],
      [u0, v0],
      [u0, v1],
      [u1, v1],
      aoBottom,
      aoBottom,
      aoTop,
      aoTop
    );
  }
}

function addSideAlcoveWall(b: MeshBuilder, side: -1 | 1) {
  const wallX = side * HALF_W;
  const recessX = side * (HALF_W + 0.72);
  const nx = -side; // inward normal
  const zBayStart = -0.68;
  const zNicheFront = -1.85;
  const zNicheBack = -4.75;
  const zBayEnd = -BAY_LEN;
  const nicheCenterZ = (zNicheFront + zNicheBack) * 0.5;
  const nicheRadius = (zNicheFront - zNicheBack) * 0.5; // 1.45 m
  const nicheSpringY = 0.92;
  const curbY = 0.16;

  // Front and back wall piers flanking the arched niche
  addPlaneX(b, wallX, curbY, SPRING_Y, zBayStart, zNicheFront, nx, 0.78, 0.86);
  addPlaneX(b, wallX, curbY, SPRING_Y, zNicheBack, zBayEnd, nx, 0.78, 0.86);

  // Niche side jambs (extending from wallX into recessX)
  const xMin = Math.min(wallX, recessX);
  const xMax = Math.max(wallX, recessX);
  addPlaneZ(b, zNicheFront, xMin, xMax, curbY, nicheSpringY, -1, 0.58, 0.66);
  addPlaneZ(b, zNicheBack, xMin, xMax, curbY, nicheSpringY, 1, 0.58, 0.66);

  // Recessed floor lip inside the niche (just above water)
  addPlaneY(b, curbY, xMin, xMax, zNicheFront, zNicheBack, 1, 0.56, 0.56);

  // Recessed back wall inside the niche (darker AO for sculptural depth)
  addPlaneX(b, recessX, curbY, nicheSpringY + nicheRadius + 0.05, zNicheFront, zNicheBack, nx, 0.48, 0.56);

  // Semicircular arch spandrel & recessed soffit (12 segments)
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const t0 = (i / segs) * Math.PI;
    const t1 = ((i + 1) / segs) * Math.PI;

    const z0 = nicheCenterZ + Math.cos(t0) * nicheRadius;
    const y0 = nicheSpringY + Math.sin(t0) * nicheRadius;
    const z1 = nicheCenterZ + Math.cos(t1) * nicheRadius;
    const y1 = nicheSpringY + Math.sin(t1) * nicheRadius;

    // Wall spandrel above the arch curve up to SPRING_Y
    const u0 = z0 / TILE_SIZE;
    const u1 = z1 / TILE_SIZE;
    const vTop = SPRING_Y / TILE_SIZE;
    if (nx > 0) {
      pushQuad(
        b,
        [wallX, y0, z0],
        [wallX, y1, z1],
        [wallX, SPRING_Y, z1],
        [wallX, SPRING_Y, z0],
        [1, 0, 0],
        [u0, y0 / TILE_SIZE],
        [u1, y1 / TILE_SIZE],
        [u1, vTop],
        [u0, vTop],
        0.84,
        0.84,
        0.74,
        0.74
      );
    } else {
      pushQuad(
        b,
        [wallX, y1, z1],
        [wallX, y0, z0],
        [wallX, SPRING_Y, z0],
        [wallX, SPRING_Y, z1],
        [-1, 0, 0],
        [u1, y1 / TILE_SIZE],
        [u0, y0 / TILE_SIZE],
        [u0, vTop],
        [u1, vTop],
        0.84,
        0.84,
        0.74,
        0.74
      );
    }

    // Inner curved arch soffit extruding from wallX to recessX
    const midT = (t0 + t1) * 0.5;
    const soffitN: [number, number, number] = [0, -Math.sin(midT), -Math.cos(midT)];
    const arc0 = (t0 * nicheRadius) / TILE_SIZE;
    const arc1 = (t1 * nicheRadius) / TILE_SIZE;
    const d0 = 0;
    const d1 = 0.72 / TILE_SIZE;

    if (side < 0) {
      pushQuad(
        b,
        [wallX, y0, z0],
        [recessX, y0, z0],
        [recessX, y1, z1],
        [wallX, y1, z1],
        soffitN,
        [d0, arc0],
        [d1, arc0],
        [d1, arc1],
        [d0, arc1],
        0.76,
        0.48,
        0.48,
        0.76
      );
    } else {
      pushQuad(
        b,
        [recessX, y0, z0],
        [wallX, y0, z0],
        [wallX, y1, z1],
        [recessX, y1, z1],
        soffitN,
        [d1, arc0],
        [d0, arc0],
        [d0, arc1],
        [d1, arc1],
        0.48,
        0.76,
        0.76,
        0.48
      );
    }
  }
}

export function buildBayGeometry(gl: OGLRenderingContext): Geometry {
  const b = createBuilder();

  const pilasterInnerX = 2.68;
  const pilasterBackZ = -0.68;
  const stepOuterX = 2.42;
  const curbInnerX = 2.86;
  const stepY = -0.44;
  const curbY = 0.16;

  // 1. Submerged central pool basin floor
  addPlaneY(b, FLOOR_Y, -stepOuterX, stepOuterX, 0, -BAY_LEN, 1, 0.72, 0.72);

  // 2. Submerged pool steps and waterline curb along left and right edges
  for (const side of [-1, 1] as const) {
    const innerEdge = side * stepOuterX;
    const curbEdge = side * curbInnerX;
    const wallEdge = side * HALF_W;

    // Step riser from FLOOR_Y to stepY
    addPlaneX(b, innerEdge, FLOOR_Y, stepY, 0, -BAY_LEN, -side, 0.56, 0.78);
    // Step tread at stepY
    addPlaneY(
      b,
      stepY,
      Math.min(innerEdge, curbEdge),
      Math.max(innerEdge, curbEdge),
      0,
      -BAY_LEN,
      1,
      0.76,
      0.76
    );
    // Curb riser from stepY up past waterline to curbY
    addPlaneX(b, curbEdge, stepY, curbY, 0, -BAY_LEN, -side, 0.68, 0.88);
    // Curb top deck at curbY
    addPlaneY(
      b,
      curbY,
      Math.min(curbEdge, wallEdge),
      Math.max(curbEdge, wallEdge),
      0,
      -BAY_LEN,
      1,
      0.86,
      0.86
    );
  }

  // 3. Recessed arched side walls (left and right alcoves)
  addSideAlcoveWall(b, -1);
  addSideAlcoveWall(b, 1);

  // 4. Structural pilasters projecting inward at bay entrance (z in [0, -0.68])
  for (const side of [-1, 1] as const) {
    const xInner = side * pilasterInnerX;
    const xOuter = side * HALF_W;
    const xMin = Math.min(xInner, xOuter);
    const xMax = Math.max(xInner, xOuter);

    // Front face (+Z)
    addPlaneZ(b, 0, xMin, xMax, FLOOR_Y, SPRING_Y, 1, 0.78, 0.92);
    // Back face (-Z)
    addPlaneZ(b, pilasterBackZ, xMin, xMax, FLOOR_Y, SPRING_Y, -1, 0.72, 0.86);
    // Inner face toward corridor
    addPlaneX(b, xInner, FLOOR_Y, SPRING_Y, 0, pilasterBackZ, -side, 0.84, 0.94);
  }

  // 5. Transverse vaulted arch rib (z in [0, -0.68]) & continuous vaulted ceiling shell
  const archSegs = 16;
  const rInner = pilasterInnerX;
  const rOuter = HALF_W;
  const skyStartSeg = 6;
  const skyEndSeg = 10; // central 4 segments open for skylight
  const skyFrontZ = -1.9;
  const skyBackZ = -4.7;
  const skyTopY = SPRING_Y + rOuter + 0.85;

  for (let i = 0; i < archSegs; i++) {
    const a0 = (i / archSegs) * Math.PI;
    const a1 = ((i + 1) / archSegs) * Math.PI;
    const midA = (a0 + a1) * 0.5;

    const ix0 = Math.cos(a0) * rInner;
    const iy0 = SPRING_Y + Math.sin(a0) * rInner;
    const ix1 = Math.cos(a1) * rInner;
    const iy1 = SPRING_Y + Math.sin(a1) * rInner;

    const ox0 = Math.cos(a0) * rOuter;
    const oy0 = SPRING_Y + Math.sin(a0) * rOuter;
    const ox1 = Math.cos(a1) * rOuter;
    const oy1 = SPRING_Y + Math.sin(a1) * rOuter;

    // Front ring face (+Z) of transverse arch rib
    pushQuad(
      b,
      [ox0, oy0, 0],
      [ix0, iy0, 0],
      [ix1, iy1, 0],
      [ox1, oy1, 0],
      [0, 0, 1],
      [ox0 / TILE_SIZE, oy0 / TILE_SIZE],
      [ix0 / TILE_SIZE, iy0 / TILE_SIZE],
      [ix1 / TILE_SIZE, iy1 / TILE_SIZE],
      [ox1 / TILE_SIZE, oy1 / TILE_SIZE],
      0.8,
      0.92,
      0.92,
      0.8
    );

    // Back ring face (-Z) of transverse arch rib
    pushQuad(
      b,
      [ix0, iy0, pilasterBackZ],
      [ox0, oy0, pilasterBackZ],
      [ox1, oy1, pilasterBackZ],
      [ix1, iy1, pilasterBackZ],
      [0, 0, -1],
      [ix0 / TILE_SIZE, iy0 / TILE_SIZE],
      [ox0 / TILE_SIZE, oy0 / TILE_SIZE],
      [ox1 / TILE_SIZE, oy1 / TILE_SIZE],
      [ix1 / TILE_SIZE, iy1 / TILE_SIZE],
      0.88,
      0.74,
      0.74,
      0.88
    );

    // Inner soffit of transverse arch rib
    const inN: [number, number, number] = [-Math.cos(midA), -Math.sin(midA), 0];
    const arcIn0 = (a0 * rInner) / TILE_SIZE;
    const arcIn1 = (a1 * rInner) / TILE_SIZE;
    pushQuad(
      b,
      [ix0, iy0, 0],
      [ix0, iy0, pilasterBackZ],
      [ix1, iy1, pilasterBackZ],
      [ix1, iy1, 0],
      inN,
      [0, arcIn0],
      [pilasterBackZ / TILE_SIZE, arcIn0],
      [pilasterBackZ / TILE_SIZE, arcIn1],
      [0, arcIn1],
      0.9,
      0.86,
      0.86,
      0.9
    );

    // Outer barrel-vault ceiling shell between ribs (z in [pilasterBackZ, -BAY_LEN])
    const arcOut0 = (a0 * rOuter) / TILE_SIZE;
    const arcOut1 = (a1 * rOuter) / TILE_SIZE;
    const isSkylightSlot = i >= skyStartSeg && i < skyEndSeg;

    if (!isSkylightSlot) {
      pushQuad(
        b,
        [ox0, oy0, pilasterBackZ],
        [ox0, oy0, -BAY_LEN],
        [ox1, oy1, -BAY_LEN],
        [ox1, oy1, pilasterBackZ],
        inN,
        [pilasterBackZ / TILE_SIZE, arcOut0],
        [-BAY_LEN / TILE_SIZE, arcOut0],
        [-BAY_LEN / TILE_SIZE, arcOut1],
        [pilasterBackZ / TILE_SIZE, arcOut1],
        0.78,
        0.84,
        0.84,
        0.78
      );
    } else {
      // Ceiling segments fore and aft of the recessed skylight well
      pushQuad(
        b,
        [ox0, oy0, pilasterBackZ],
        [ox0, oy0, skyFrontZ],
        [ox1, oy1, skyFrontZ],
        [ox1, oy1, pilasterBackZ],
        inN,
        [pilasterBackZ / TILE_SIZE, arcOut0],
        [skyFrontZ / TILE_SIZE, arcOut0],
        [skyFrontZ / TILE_SIZE, arcOut1],
        [pilasterBackZ / TILE_SIZE, arcOut1],
        0.84,
        0.96,
        0.96,
        0.84
      );
      pushQuad(
        b,
        [ox0, oy0, skyBackZ],
        [ox0, oy0, -BAY_LEN],
        [ox1, oy1, -BAY_LEN],
        [ox1, oy1, skyBackZ],
        inN,
        [skyBackZ / TILE_SIZE, arcOut0],
        [-BAY_LEN / TILE_SIZE, arcOut0],
        [-BAY_LEN / TILE_SIZE, arcOut1],
        [skyBackZ / TILE_SIZE, arcOut1],
        0.96,
        0.84,
        0.84,
        0.96
      );

      // Vertical front & back skylight well liners
      pushQuad(
        b,
        [ox0, oy0, skyFrontZ],
        [ox1, oy1, skyFrontZ],
        [ox1, skyTopY, skyFrontZ],
        [ox0, skyTopY, skyFrontZ],
        [0, 0, -1],
        [ox0 / TILE_SIZE, oy0 / TILE_SIZE],
        [ox1 / TILE_SIZE, oy1 / TILE_SIZE],
        [ox1 / TILE_SIZE, skyTopY / TILE_SIZE],
        [ox0 / TILE_SIZE, skyTopY / TILE_SIZE],
        0.95,
        0.95,
        1.0,
        1.0
      );
      pushQuad(
        b,
        [ox1, oy1, skyBackZ],
        [ox0, oy0, skyBackZ],
        [ox0, skyTopY, skyBackZ],
        [ox1, skyTopY, skyBackZ],
        [0, 0, 1],
        [ox1 / TILE_SIZE, oy1 / TILE_SIZE],
        [ox0 / TILE_SIZE, oy0 / TILE_SIZE],
        [ox0 / TILE_SIZE, skyTopY / TILE_SIZE],
        [ox1 / TILE_SIZE, skyTopY / TILE_SIZE],
        0.95,
        0.95,
        1.0,
        1.0
      );
    }
  }

  // Skylight side liners (left & right edges of the skylight opening)
  const skyLeftA = (skyEndSeg / archSegs) * Math.PI;
  const skyRightA = (skyStartSeg / archSegs) * Math.PI;
  const skyLeftX = Math.cos(skyLeftA) * rOuter;
  const skyLeftY = SPRING_Y + Math.sin(skyLeftA) * rOuter;
  const skyRightX = Math.cos(skyRightA) * rOuter;
  const skyRightY = SPRING_Y + Math.sin(skyRightA) * rOuter;
  addPlaneX(b, skyLeftX, skyLeftY, skyTopY, skyFrontZ, skyBackZ, 1, 0.94, 1.0);
  addPlaneX(b, skyRightX, skyRightY, skyTopY, skyFrontZ, skyBackZ, -1, 0.94, 1.0);

  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(b.positions) },
    normal: { size: 3, data: new Float32Array(b.normals) },
    uv: { size: 2, data: new Float32Array(b.uvs) },
    ao: { size: 1, data: new Float32Array(b.aos) },
    index: { data: new Uint16Array(b.indices) },
  });
}

export function buildSkylightCapGeometry(gl: OGLRenderingContext): Geometry {
  const skyFrontZ = -1.9;
  const skyBackZ = -4.7;
  const skyHalfX = Math.cos((6 / 16) * Math.PI) * HALF_W;
  const skyTopY = SPRING_Y + HALF_W + 0.84;

  const positions = new Float32Array([
    -skyHalfX, skyTopY, skyBackZ,
     skyHalfX, skyTopY, skyBackZ,
     skyHalfX, skyTopY, skyFrontZ,
    -skyHalfX, skyTopY, skyFrontZ,
  ]);
  const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);

  return new Geometry(gl, {
    position: { size: 3, data: positions },
    uv: { size: 2, data: uvs },
    index: { data: indices },
  });
}

export function buildWaterGeometry(gl: OGLRenderingContext): Geometry {
  const segX = 14;
  const segZ = 44;
  const width = HALF_W * 2.0 + 0.2;
  const zNear = 3.0;
  const zFar = -62.0;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ;
    const z = zNear + (zFar - zNear) * vz;
    for (let ix = 0; ix <= segX; ix++) {
      const vx = ix / segX;
      const x = -width * 0.5 + width * vx;
      positions.push(x, WATER_Y, z);
      uvs.push(vx, vz);
    }
  }

  const row = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(positions) },
    uv: { size: 2, data: new Float32Array(uvs) },
    index: { data: new Uint16Array(indices) },
  });
}

export function buildPortalPanelGeometry(gl: OGLRenderingContext): Geometry {
  // Vertical backlit glass monolith recessed cleanly inside a side alcove arch
  const halfZ = 0.72;
  const yMin = 0.34;
  const yMax = 2.08;
  const positions = new Float32Array([
    0, yMin,  halfZ,
    0, yMin, -halfZ,
    0, yMax, -halfZ,
    0, yMax,  halfZ,
  ]);
  const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);

  return new Geometry(gl, {
    position: { size: 3, data: positions },
    uv: { size: 2, data: uvs },
    index: { data: indices },
  });
}

import { Camera, Mesh, Program, Renderer, Transform, Vec3 } from 'ogl';
import {
  BAY_LEN,
  HALF_W,
  WATER_Y,
  buildBayGeometry,
  buildPortalPanelGeometry,
  buildSkylightCapGeometry,
  buildWaterGeometry,
} from './geometry';
import {
  PORTAL_FRAGMENT,
  PORTAL_VERTEX,
  SKYLIGHT_FRAGMENT,
  SKYLIGHT_VERTEX,
  TILE_FRAGMENT,
  TILE_VERTEX,
  WATER_FRAGMENT,
  WATER_VERTEX,
} from './shaders';

export interface PortalSpec {
  id: string;
  depthMeters: number;
  side: 'left' | 'right';
}

export interface PortalScreenState {
  id: string;
  visible: boolean;
  x: number;
  y: number;
  opacity: number;
  distance: number;
}

export interface PoolroomCallbacks {
  onFrame?: (state: {
    progress: number;
    depthMeters: number;
    portals: PortalScreenState[];
  }) => void;
  onWaterRipple?: (worldX: number, worldZ: number) => void;
}

export const MAX_TRAVEL_METERS = 42.0;
const BAY_COUNT = 11;
const EYE_Y = 1.62;
const FOG_COLOR = new Vec3(0.008, 0.027, 0.039); // #02070A

export function hasWebGLSupport(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export class PoolroomScene {
  private renderer: Renderer;
  private camera: Camera;
  private root: Transform;
  private bays: Transform[] = [];
  private waterMesh: Mesh;
  private portalPrograms: Program[] = [];
  private portalAnchors: { id: string; pos: Vec3; depthMeters: number }[] = [];

  private tileProgram: Program;
  private skylightProgram: Program;
  private waterProgram: Program;

  private targetProgress = 0;
  private currentProgress = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private currentYaw = 0;
  private currentPitch = 0;

  private rippleOrigin = new Vec3(0, -10, 99);
  private lastRippleWallTime = -10;
  private elapsed = 0;
  private lastFrameMs = 0;
  private rafId: number | null = null;
  private paused = false;
  private disposed = false;

  private isMobile: boolean;
  private dpr: number;
  private slowFrameCount = 0;
  private downgradedDpr = false;
  private width = 1280;
  private height = 800;

  private tmpVec = new Vec3();
  private tmpRayStart = new Vec3();
  private tmpRayEnd = new Vec3();
  private callbacks: PoolroomCallbacks;

  constructor(canvas: HTMLCanvasElement, portals: PortalSpec[], callbacks: PoolroomCallbacks = {}) {
    this.callbacks = callbacks;
    this.isMobile =
      window.matchMedia('(max-width: 768px)').matches ||
      window.matchMedia('(pointer: coarse)').matches;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.75);

    this.renderer = new Renderer({
      canvas,
      dpr: this.dpr,
      alpha: false,
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
    });

    const gl = this.renderer.gl;
    gl.clearColor(FOG_COLOR.x, FOG_COLOR.y, FOG_COLOR.z, 1);

    this.camera = new Camera(gl, {
      fov: this.isMobile ? 64 : 52,
      near: 0.15,
      far: 70,
    });
    this.camera.position.set(0, EYE_Y, 0);

    this.root = new Transform();

    // Portal world coordinates aligned dead-center to recessed side arches
    const portalVecs: [Vec3, Vec3, Vec3] = [
      new Vec3(-HALF_W - 0.56, 1.22, -9.3),
      new Vec3(HALF_W + 0.56, 1.22, -21.3),
      new Vec3(-HALF_W - 0.56, 1.22, -33.3),
    ];

    portals.slice(0, 3).forEach((spec, idx) => {
      const sign = spec.side === 'left' ? -1 : 1;
      portalVecs[idx] = new Vec3(sign * (HALF_W + 0.56), 1.22, -spec.depthMeters);
      this.portalAnchors.push({
        id: spec.id,
        depthMeters: spec.depthMeters,
        pos: new Vec3(sign * (HALF_W - 0.25), 1.44, -spec.depthMeters),
      });
    });

    this.tileProgram = new Program(gl, {
      vertex: TILE_VERTEX,
      fragment: TILE_FRAGMENT,
      cullFace: false,
      uniforms: {
        uTime: { value: 0 },
        uFogDensity: { value: 0.048 },
        uDepthDarken: { value: 1.0 },
        uFogColor: { value: FOG_COLOR },
        uCameraPos: { value: new Vec3(0, EYE_Y, 0) },
        uPortal0: { value: portalVecs[0] },
        uPortal1: { value: portalVecs[1] },
        uPortal2: { value: portalVecs[2] },
      },
    });

    this.skylightProgram = new Program(gl, {
      vertex: SKYLIGHT_VERTEX,
      fragment: SKYLIGHT_FRAGMENT,
      cullFace: false,
      uniforms: {
        uFogDensity: { value: 0.048 },
        uDepthDarken: { value: 1.0 },
        uFogColor: { value: FOG_COLOR },
      },
    });

    this.waterProgram = new Program(gl, {
      vertex: WATER_VERTEX,
      fragment: WATER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      cullFace: false,
      uniforms: {
        uTime: { value: 0 },
        uFogDensity: { value: 0.048 },
        uDepthDarken: { value: 1.0 },
        uFogColor: { value: FOG_COLOR },
        uCameraPos: { value: new Vec3(0, EYE_Y, 0) },
        uRipple: { value: this.rippleOrigin },
        uPortal0: { value: portalVecs[0] },
        uPortal1: { value: portalVecs[1] },
        uPortal2: { value: portalVecs[2] },
      },
    });

    const bayGeometry = buildBayGeometry(gl);
    const skyGeometry = buildSkylightCapGeometry(gl);

    for (let i = 0; i < BAY_COUNT; i++) {
      const bayGroup = new Transform();
      bayGroup.setParent(this.root);

      const shell = new Mesh(gl, {
        geometry: bayGeometry,
        program: this.tileProgram,
        frustumCulled: false,
      });
      shell.setParent(bayGroup);

      const cap = new Mesh(gl, {
        geometry: skyGeometry,
        program: this.skylightProgram,
        frustumCulled: false,
      });
      cap.setParent(bayGroup);

      this.bays.push(bayGroup);
    }

    const portalGeometry = buildPortalPanelGeometry(gl);
    portals.slice(0, 3).forEach((spec) => {
      const sign = spec.side === 'left' ? -1 : 1;
      const program = new Program(gl, {
        vertex: PORTAL_VERTEX,
        fragment: PORTAL_FRAGMENT,
        transparent: true,
        depthWrite: false,
        cullFace: false,
        uniforms: {
          uTime: { value: 0 },
          uFogDensity: { value: 0.048 },
          uHighlight: { value: 0 },
          uFogColor: { value: FOG_COLOR },
        },
      });
      const mesh = new Mesh(gl, {
        geometry: portalGeometry,
        program,
        frustumCulled: false,
      });
      mesh.position.set(sign * (HALF_W + 0.56), 0, -spec.depthMeters);
      mesh.setParent(this.root);
      this.portalPrograms.push(program);
    });

    this.waterMesh = new Mesh(gl, {
      geometry: buildWaterGeometry(gl),
      program: this.waterProgram,
      frustumCulled: false,
      renderOrder: 2,
    });
    this.waterMesh.setParent(this.root);

    this.resize();
    this.attachEvents();
    this.start();
  }

  private attachEvents() {
    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  private handleResize = () => {
    this.resize();
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.stopLoop();
    } else if (!this.paused && !this.disposed) {
      this.lastFrameMs = performance.now();
      this.startLoop();
    }
  };

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile =
      window.matchMedia('(max-width: 768px)').matches ||
      window.matchMedia('(pointer: coarse)').matches;
    if (!this.downgradedDpr) {
      this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.75);
    }
    this.renderer.dpr = this.dpr;
    this.renderer.setSize(this.width, this.height);
    this.camera.perspective({
      aspect: this.width / Math.max(this.height, 1),
      fov: this.isMobile ? 64 : 52,
    });
  }

  setTargetProgress(p: number) {
    this.targetProgress = Math.max(0, Math.min(1, p));
  }

  setLookOffset(nx: number, ny: number) {
    // Clamped gentle look parallax (yaw +-9 deg, pitch +-5 deg)
    this.targetYaw = Math.max(-1, Math.min(1, nx)) * -0.155;
    this.targetPitch = Math.max(-1, Math.min(1, ny)) * -0.088;
  }

  triggerRippleAtScreen(clientX: number, clientY: number) {
    const ndcX = (clientX / Math.max(this.width, 1)) * 2 - 1;
    const ndcY = 1 - (clientY / Math.max(this.height, 1)) * 2;

    this.tmpRayStart.set(ndcX, ndcY, -1);
    this.tmpRayEnd.set(ndcX, ndcY, 1);
    this.camera.unproject(this.tmpRayStart);
    this.camera.unproject(this.tmpRayEnd);

    const dirY = this.tmpRayEnd.y - this.tmpRayStart.y;
    let hitX = 0;
    let hitZ = this.camera.position.z - 5.5;

    if (dirY < -0.02) {
      const t = (WATER_Y - this.tmpRayStart.y) / dirY;
      if (t > 0 && t < 30) {
        hitX = Math.max(-HALF_W + 0.3, Math.min(HALF_W - 0.3, this.tmpRayStart.x + (this.tmpRayEnd.x - this.tmpRayStart.x) * t));
        hitZ = this.tmpRayStart.z + (this.tmpRayEnd.z - this.tmpRayStart.z) * t;
      }
    }

    this.rippleOrigin.set(hitX, hitZ, 0);
    this.lastRippleWallTime = this.elapsed;
    this.callbacks.onWaterRipple?.(hitX, hitZ);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.stopLoop();
    } else if (!this.disposed) {
      this.lastFrameMs = performance.now();
      this.startLoop();
    }
  }

  private start() {
    this.lastFrameMs = performance.now();
    this.renderFrame(this.lastFrameMs);
    this.startLoop();
  }

  private startLoop() {
    if (this.rafId !== null || this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (now: number) => {
    if (this.disposed || this.paused) {
      this.rafId = null;
      return;
    }
    this.renderFrame(now);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderFrame(now: number) {
    const rawDtMs = now - this.lastFrameMs;
    this.lastFrameMs = now;
    const dt = Math.min(Math.max(rawDtMs / 1000, 0.001), 0.05);
    this.elapsed += dt;

    // Adaptive DPR governor to keep mobile scrolling smooth
    if (this.isMobile && !this.downgradedDpr && rawDtMs > 28 && rawDtMs < 200) {
      this.slowFrameCount++;
      if (this.slowFrameCount >= 22) {
        this.downgradedDpr = true;
        this.dpr = 0.85;
        this.renderer.dpr = this.dpr;
        this.renderer.setSize(this.width, this.height);
      }
    } else if (rawDtMs <= 22) {
      this.slowFrameCount = Math.max(0, this.slowFrameCount - 1);
    }

    // Damped inertial camera travel down -Z
    const lerpRate = 1 - Math.exp(-dt * 6.5);
    this.currentProgress += (this.targetProgress - this.currentProgress) * lerpRate;
    this.currentYaw += (this.targetYaw - this.currentYaw) * (1 - Math.exp(-dt * 5.0));
    this.currentPitch += (this.targetPitch - this.currentPitch) * (1 - Math.exp(-dt * 5.0));

    const depthMeters = this.currentProgress * MAX_TRAVEL_METERS;
    const camZ = -depthMeters;

    // Subtle calm wading bob & lateral breath drift
    const speed = Math.abs(this.targetProgress - this.currentProgress);
    const bobY = Math.sin(this.elapsed * 1.15) * 0.018 + Math.sin(depthMeters * 1.8) * Math.min(speed * 0.35, 0.028);
    const swayX = Math.sin(this.elapsed * 0.42) * 0.04;

    this.camera.position.set(swayX, EYE_Y + bobY, camZ);
    const lookDist = 8.0;
    const lookX = swayX + Math.sin(this.currentYaw) * lookDist;
    const lookY = EYE_Y + bobY + Math.sin(this.currentPitch) * lookDist - 0.14;
    this.camera.lookAt([lookX, lookY, camZ - lookDist]);
    this.camera.updateMatrixWorld();

    // Recycle the 11 architectural bays endlessly ahead of the camera
    const baseBayIndex = Math.floor(depthMeters / BAY_LEN) - 1;
    for (let i = 0; i < this.bays.length; i++) {
      const bayIdx = baseBayIndex + i;
      this.bays[i].position.z = -bayIdx * BAY_LEN;
    }

    // Keep continuous water plane anchored to camera Z
    this.waterMesh.position.z = camZ;

    // Progressive darkening: bright daylight near entry, deeper abyssal mood toward Deep End
    const depthDarken = 1.0 - this.currentProgress * 0.56;
    const fogDensity = 0.047 + this.currentProgress * 0.014;

    this.tileProgram.uniforms.uTime.value = this.elapsed;
    this.tileProgram.uniforms.uFogDensity.value = fogDensity;
    this.tileProgram.uniforms.uDepthDarken.value = depthDarken;
    (this.tileProgram.uniforms.uCameraPos.value as Vec3).copy(this.camera.position);

    this.skylightProgram.uniforms.uFogDensity.value = fogDensity;
    this.skylightProgram.uniforms.uDepthDarken.value = depthDarken;

    this.waterProgram.uniforms.uTime.value = this.elapsed;
    this.waterProgram.uniforms.uFogDensity.value = fogDensity;
    this.waterProgram.uniforms.uDepthDarken.value = depthDarken;
    (this.waterProgram.uniforms.uCameraPos.value as Vec3).copy(this.camera.position);

    const rippleAge = this.elapsed - this.lastRippleWallTime;
    this.rippleOrigin.z = rippleAge >= 0 && rippleAge < 2.2 ? rippleAge : 99;

    // Project 3D portal anchors to 2D viewport coordinates for diegetic HTML plaques
    const portalStates: PortalScreenState[] = [];
    for (let i = 0; i < this.portalAnchors.length; i++) {
      const anchor = this.portalAnchors[i];
      const dz = anchor.depthMeters - depthMeters; // positive when ahead of camera
      const inRange = this.currentProgress > 0.04 && dz > 1.8 && dz < 7.6;

      const prog = this.portalPrograms[i];
      if (prog) {
        prog.uniforms.uTime.value = this.elapsed;
        prog.uniforms.uFogDensity.value = fogDensity;
        prog.uniforms.uHighlight.value = inRange ? Math.max(0, 1 - Math.abs(dz - 4.6) / 3.4) : 0;
      }

      if (!inRange) {
        portalStates.push({ id: anchor.id, visible: false, x: 0, y: 0, opacity: 0, distance: dz });
        continue;
      }

      this.tmpVec.copy(anchor.pos);
      this.camera.project(this.tmpVec);

      const sx = (this.tmpVec.x * 0.5 + 0.5) * this.width;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * this.height;
      const fadeIn = Math.min(1, (7.6 - dz) / 1.4);
      const fadeOut = Math.min(1, (dz - 1.8) / 1.1);
      const entryReveal = Math.min(1, (this.currentProgress - 0.04) / 0.03);
      const opacity = Math.max(0, Math.min(1, fadeIn * fadeOut * entryReveal));

      // Keep full plaque safely inside viewport margins on both 390px mobile and desktop
      const plaqueWidth = this.isMobile ? Math.min(232, this.width - 32) : 256;
      const padX = plaqueWidth * 0.5 + 18;
      const clampedX = Math.max(padX, Math.min(this.width - padX, sx));
      const clampedY = Math.max(108, Math.min(this.height - 134, sy));

      portalStates.push({
        id: anchor.id,
        visible: opacity > 0.04,
        x: clampedX,
        y: clampedY,
        opacity,
        distance: dz,
      });
    }

    this.renderer.render({ scene: this.root, camera: this.camera });

    this.callbacks.onFrame?.({
      progress: this.currentProgress,
      depthMeters,
      portals: portalStates,
    });
  }

  dispose() {
    this.disposed = true;
    this.stopLoop();
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }
}

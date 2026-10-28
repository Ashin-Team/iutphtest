import * as THREE from "three";
import { DipoleFieldModel, type FinState } from "./field";
import { createTaperedFinGeometry, generateShellInstances, type HeroCandidate } from "./geometry";
import type { KineticHeroInstance } from "./types";

type HeroState = "loading" | "running" | "paused" | "static" | "context-lost" | "disposed";

export function pointerPosition(
  base: THREE.Vector3,
  pointer: THREE.Vector3,
  active: boolean,
  out: THREE.Vector3,
  direction: THREE.Vector3,
): void {
  out.copy(base);
  if (!active) return;
  direction.subVectors(base, pointer);
  const distanceSq = direction.lengthSq();
  if (Number.isFinite(distanceSq) && distanceSq > 1e-12) {
    out.addScaledVector(direction.normalize(), Math.exp(-distanceSq * 0.55) * 0.12);
  }
}

export interface CameraFitResult {
  isMobile: boolean;
  targetX: number;
  targetY: number;
  targetZ: number;
  camPos: THREE.Vector3;
  distance: number;
  fov: number;
  aspect: number;
}

export function calculateCameraFit(
  width: number,
  height: number,
  candidate: HeroCandidate = "A",
  cameraFov: number = 38,
): CameraFitResult {
  const isMobile = width <= 700;
  const isMobileQuality = width <= 520;
  const aspect = width / height;
  const vFovRad = THREE.MathUtils.degToRad(cameraFov / 2);

  if (isMobile) {
    // Continuous target offset: centers the dipole toroid in screen space
    // with a slight elevation so upper loops frame the headline.
    const t = Math.max(0, Math.min(1, (width - 320) / (700 - 320)));
    const targetX = -0.50 + t * 0.25;
    const targetY = 0.10 - t * 0.04;
    const targetZ = 0;
    const elev = 0.28;
    const azim = 0.44;

    // Conservative camera-space sculpture half-width for Candidate A/B/C:
    // True outer radius is ~5.47 (A), ~5.78 (B), ~5.05 (C).
    // Including fin geometry volume, breathing flux pulse (~3.5%), and safe margins:
    const baseHalfWidth = candidate === "B" ? 5.6 : candidate === "C" ? 5.0 : 5.3;
    const halfWidth = isMobileQuality ? baseHalfWidth : baseHalfWidth * 1.08;
    const targetMargin = 0.78;
    const requiredDistH = halfWidth / (Math.tan(vFovRad) * aspect * targetMargin);
    const requiredDistV = (isMobileQuality ? 2.6 : 3.6) / (Math.tan(vFovRad) * 0.80);
    const distance = Math.max(requiredDistV, requiredDistH);

    const camPos = new THREE.Vector3(
      targetX + distance * Math.cos(elev) * Math.sin(azim),
      targetY + distance * Math.sin(elev),
      distance * Math.cos(elev) * Math.cos(azim),
    );

    return { isMobile, targetX, targetY, targetZ, camPos, distance, fov: cameraFov, aspect };
  } else {
    const targetX = 0.85;
    const targetY = 0;
    const targetZ = 0;
    const elev = 0.44; // ~25 deg elevation
    const azim = 0.68; // ~39 deg azimuth
    const halfWidth = 4.8 + targetX;
    const distance = Math.max(
      10.2,
      halfWidth / (Math.tan(vFovRad) * aspect),
    );
    const camPos = new THREE.Vector3(
      targetX + distance * Math.cos(elev) * Math.sin(azim),
      distance * Math.sin(elev),
      distance * Math.cos(elev) * Math.cos(azim),
    );
    return { isMobile, targetX, targetY, targetZ, camPos, distance, fov: cameraFov, aspect };
  }
}

export class KineticHeroEngine {
  private readonly container: HTMLElement;
  private readonly hero: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  private readonly fieldModel = new DipoleFieldModel();
  private readonly dummy = new THREE.Object3D();
  private readonly raycaster = new THREE.Raycaster();
  private readonly mouse = new THREE.Vector2();
  private readonly interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly pointerWorld = new THREE.Vector3();
  private readonly temp = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly field = new THREE.Vector3();
  private readonly pointerTarget = new THREE.Vector3();
  private readonly rollAxis = new THREE.Vector3();
  private readonly rollQuat = new THREE.Quaternion();
  private pointerActive = false;
  private readonly abort = new AbortController();
  private renderer: THREE.WebGLRenderer | null = null;
  private mesh: THREE.InstancedMesh | null = null;
  private fins: FinState[] = [];
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private removalObserver: MutationObserver | null = null;
  private frame = 0;
  private lastTime = 0;
  private elapsed = 0;
  private frameCount = 0;
  private state: HeroState = "loading";
  private visible = false;
  private reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private mobileQuality = false;
  private width = 0;
  private height = 0;
  private baseCamPos = new THREE.Vector3();
  private currentTargetX = 0.85;
  private currentTargetY = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.hero = container.parentElement!;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "hero-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.tabIndex = -1;
    this.container.append(this.canvas);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.addLighting();
      this.resizeObserver = new ResizeObserver(() => this.updateSize());
      this.resizeObserver.observe(this.container);
      this.updateSize();
      this.createInstances();
      this.bindEvents();
      this.syncState();
    } catch (error) {
      console.warn("[KineticHero] WebGL unavailable; showing the static field.", error);
      this.fail();
    }
  }

  private getCandidate(): HeroCandidate {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("candidate");
      if (p === "B" || p === "C") return p;
    }
    return "A";
  }

  private addLighting(): void {
    // 1. Hemisphere ambient: soft steel-blue sky with deep charcoal ground
    this.scene.add(new THREE.HemisphereLight(0x94b4cf, 0x0c1420, 1.8));

    // 2. Key directional light: crisp cool titanium light sculpting blade ridges
    const key = new THREE.DirectionalLight(0xf2f7fc, 2.9);
    key.position.set(-5, 7, 7);
    this.scene.add(key);

    // 3. Fill directional light: muted deep slate luminous fill from below-rear
    const fill = new THREE.DirectionalLight(0x384d63, 1.8);
    fill.position.set(6, -3, -3);
    this.scene.add(fill);

    // 4. Rim directional light: ice-cyan accent carving blade edges against dark hero
    const rim = new THREE.DirectionalLight(0x72d5e6, 2.5);
    rim.position.set(4, 5, -8);
    this.scene.add(rim);
  }

  private createInstances(): void {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      (this.mesh.material as THREE.Material).dispose();
    }

    const candidate = this.getCandidate();
    this.fins = generateShellInstances(this.mobileQuality, candidate);

    // Refined architectural metallic material
    const material = new THREE.MeshStandardMaterial({
      color: 0xd2dde8,
      metalness: 0.72,
      roughness: 0.32,
      emissive: 0x0e1722,
      emissiveIntensity: 0.16,
    });

    this.mesh = new THREE.InstancedMesh(
      createTaperedFinGeometry(candidate),
      material,
      this.fins.length,
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // Cohesive dark palette: titanium, gunmetal, steel, with rare cyan and lavender accents
    const titanium = new THREE.Color(0x6e8296);
    const gunmetal = new THREE.Color(0x4e6175);
    const steel = new THREE.Color(0x889db0);
    const iceCyan = new THREE.Color(0x5dd8ea);
    const violetSlate = new THREE.Color(0x9894b8);

    this.fins.forEach((fin, index) => {
      let color: THREE.Color;
      if (fin.isAccent) {
        color = index % 36 === 0 ? violetSlate : iceCyan;
      } else {
        const mod = index % 3;
        color = mod === 0 ? titanium : mod === 1 ? gunmetal : steel;
      }
      this.mesh!.setColorAt(index, color);

      this.dummy.position.copy(fin.currentPos);
      this.dummy.quaternion.copy(fin.currentQuat);
      this.dummy.scale.copy(fin.scale);
      this.dummy.updateMatrix();
      this.mesh!.setMatrixAt(index, this.dummy.matrix);
    });

    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.mesh);
  }

  private bindEvents(): void {
    const { signal } = this.abort;
    this.hero.addEventListener("pointermove", this.onPointerMove, { signal, passive: true });
    this.hero.addEventListener("pointerleave", () => { this.pointerActive = false; }, { signal });
    window.addEventListener("blur", () => { this.pointerActive = false; }, { signal });
    this.canvas.addEventListener("webglcontextlost", this.onContextLost, { signal });
    this.canvas.addEventListener("webglcontextrestored", this.onContextRestored, { signal });
    document.addEventListener("visibilitychange", () => this.syncState(), { signal });
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", event => {
      this.reducedMotion = event.matches;
      if (event.matches) {
        this.pointerActive = false;
        this.renderStaticFrame();
      }
      this.syncState();
    }, { signal });
    window.addEventListener("pagehide", event => {
      if (event.persisted) this.stop("paused");
      else this.dispose();
    }, { signal });
    window.addEventListener("pageshow", () => this.syncState(), { signal });

    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.syncState();
    }, { threshold: 0.02 });
    this.intersectionObserver.observe(this.container);

    this.removalObserver = new MutationObserver(() => {
      if (!this.container.isConnected) this.dispose();
    });
    this.removalObserver.observe(this.hero, { childList: true });
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (
      event.pointerType !== "mouse" ||
      this.reducedMotion ||
      (event.target instanceof Element && event.target.closest(".hero-copy,a,button,input"))
    ) {
      this.pointerActive = false;
      return;
    }
    const rect = this.container.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      this.pointerActive = false;
      return;
    }
    this.mouse.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Interaction plane coplanar with the sculpture's 3D center and facing the camera
    this.camera.getWorldDirection(this.temp).negate();
    this.interactionPlane.setFromNormalAndCoplanarPoint(
      this.temp,
      new THREE.Vector3(this.currentTargetX, this.currentTargetY, 0),
    );

    if (this.raycaster.ray.intersectPlane(this.interactionPlane, this.pointerWorld)) {
      this.pointerTarget.copy(this.pointerWorld);
      this.pointerActive = true;
    }
  };

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    this.stop("context-lost");
    this.container.dataset.ready = "false";
  };

  private onContextRestored = (): void => {
    try {
      this.state = "static";
      this.container.dataset.motion = "static";
      this.renderStaticFrame();
      this.syncState();
    } catch (error) {
      console.warn("[KineticHero] WebGL recovery failed; keeping the static field.", error);
      this.fail();
    }
  };

  private updateSize(): void {
    if (!this.renderer) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    const isMobile = width <= 700;
    const isMobileQuality = width <= 520;
    if (width === this.width && height === this.height && isMobileQuality === this.mobileQuality) return;
    this.width = width;
    this.height = height;

    if (isMobileQuality !== this.mobileQuality && this.mesh) {
      this.mobileQuality = isMobileQuality;
      this.createInstances();
    } else {
      this.mobileQuality = isMobileQuality;
    }

    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.15 : 1.6));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;

    const fit = calculateCameraFit(width, height, this.getCandidate(), this.camera.fov);
    this.currentTargetX = fit.targetX;
    this.currentTargetY = fit.targetY;
    this.baseCamPos.copy(fit.camPos);

    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.currentTargetX, this.currentTargetY, 0);
    this.camera.updateProjectionMatrix();
  }

  private syncState(): void {
    if (!this.renderer || this.state === "disposed" || this.state === "context-lost") return;
    const shouldRun = this.visible && !document.hidden && !this.reducedMotion;
    if (shouldRun) {
      if (this.state !== "running") {
        this.state = "running";
        this.container.dataset.motion = "running";
        this.lastTime = performance.now();
        this.schedule();
      }
    } else {
      const next: "static" | "paused" = this.reducedMotion ? "static" : "paused";
      if (this.state !== next) this.stop(next);
      if (this.reducedMotion && this.frameCount === 0) this.renderStaticFrame();
    }
  }

  private stop(state: Exclude<HeroState, "loading">): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (this.state !== "disposed") this.state = state;
    this.container.dataset.motion = state;
  }

  private schedule(): void {
    if (!this.frame && this.state === "running") this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.frame = 0;
    if (!this.container.isConnected) return this.dispose();
    if (this.state !== "running" || !this.renderer) return;
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    const reveal = Math.min(1, this.elapsed / 0.7);
    const eased = 1 - Math.pow(1 - reveal, 3);

    try {
      // 1. Multi-axis orbital camera drift producing gentle continuous parallax
      const isMobile = this.width <= 700;
      const camParallaxX = Math.sin(this.elapsed * 0.18) * (isMobile ? 0.14 : 0.28);
      const camParallaxY = Math.cos(this.elapsed * 0.22) * (isMobile ? 0.08 : 0.16);
      const camParallaxZ = Math.sin(this.elapsed * 0.14) * (isMobile ? 0.11 : 0.22);
      this.camera.position.set(
        this.baseCamPos.x + camParallaxX,
        this.baseCamPos.y + camParallaxY,
        this.baseCamPos.z + camParallaxZ,
      );
      this.camera.lookAt(this.currentTargetX, this.currentTargetY, 0);
      this.camera.updateMatrixWorld();

      // 2. Sculptural kinetic motion & pointer interaction
      this.fins.forEach((fin, index) => {
        // A. Ambient magnetic flux breathing wave along streamline
        const fluxPulse = 1.0 + 0.032 * Math.sin(0.70 * this.elapsed + fin.phase);
        const wavePos = this.temp.copy(fin.basePos).multiplyScalar(fluxPulse);

        // B. Mouse pointer displacement (bounded deflection, smooth spring easing)
        pointerPosition(
          wavePos,
          this.pointerTarget,
          this.pointerActive && !this.reducedMotion,
          fin.currentPos,
          this.direction,
        );

        // C. Dynamic highlight roll along the streamline (specular ripple)
        this.rollAxis.set(0, 1, 0).applyQuaternion(fin.baseQuat);
        const rollAngle = 0.038 * Math.sin(0.85 * this.elapsed + fin.phase);
        this.rollQuat.setFromAxisAngle(this.rollAxis, rollAngle);
        fin.targetQuat.copy(fin.baseQuat).premultiply(this.rollQuat);
        fin.currentQuat.slerp(fin.targetQuat, 1 - Math.exp(-8 * dt));

        this.writeMatrix(fin, index, 0.78 + 0.22 * eased);
      });

      this.mesh!.instanceMatrix.needsUpdate = true;
      this.renderer.render(this.scene, this.camera);
      if (this.container.dataset.ready !== "true") this.container.dataset.ready = "true";
      this.frameCount++;
      if (this.frameCount % 12 === 0) this.container.dataset.frame = String(this.frameCount);
      this.schedule();
    } catch (error) {
      console.warn("[KineticHero] Rendering failed; keeping the static field.", error);
      this.fail();
    }
  };

  private writeMatrix(fin: FinState, index: number, scale: number): void {
    this.dummy.position.copy(fin.currentPos);
    this.dummy.quaternion.copy(fin.currentQuat);
    this.dummy.scale.copy(fin.scale).multiplyScalar(scale);
    this.dummy.updateMatrix();
    this.mesh!.setMatrixAt(index, this.dummy.matrix);
  }

  private renderStaticFrame(): void {
    if (!this.renderer || !this.mesh) return;
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.currentTargetX, this.currentTargetY, 0);
    this.camera.updateMatrixWorld();

    this.fins.forEach(fin => {
      fin.currentPos.copy(fin.basePos);
      fin.currentQuat.copy(fin.baseQuat);
      fin.targetQuat.copy(fin.baseQuat);
    });
    this.fins.forEach((fin, index) => {
      this.writeMatrix(fin, index, 1);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    if (this.container.dataset.ready !== "true") this.container.dataset.ready = "true";
  }

  private fail(): void {
    this.stop("static");
    this.abort.abort();
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.removalObserver?.disconnect();
    this.mesh?.geometry.dispose();
    (this.mesh?.material as THREE.Material | undefined)?.dispose();
    this.mesh = null;
    this.renderer?.dispose();
    this.renderer = null;
    this.canvas.remove();
    this.container.dataset.ready = "false";
  }

  public dispose(): void {
    if (this.state === "disposed") return;
    this.stop("disposed");
    this.abort.abort();
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.removalObserver?.disconnect();
    this.mesh?.geometry.dispose();
    (this.mesh?.material as THREE.Material | undefined)?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
    this.canvas.remove();
    this.container.dataset.ready = "false";
  }

  public toInstance(): KineticHeroInstance {
    return {
      dispose: () => this.dispose(),
      getState: () => this.state,
    };
  }
}

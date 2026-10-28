import * as THREE from "three";
import { DipoleFieldModel, type FinState } from "./field";
import { createTaperedFinGeometry, generateShellInstances } from "./geometry";
import type { KineticHeroInstance } from "./types";

type HeroState = "loading" | "running" | "paused" | "static" | "context-lost" | "disposed";

export function pointerPosition(base: THREE.Vector3, pointer: THREE.Vector3, active: boolean, out: THREE.Vector3, direction: THREE.Vector3): void {
  out.copy(base);
  if (!active) return;
  direction.subVectors(base, pointer);
  const distanceSq = direction.lengthSq();
  if (Number.isFinite(distanceSq) && distanceSq > 1e-12) {
    out.addScaledVector(direction.normalize(), Math.exp(-distanceSq * 0.55) * 0.12);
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
      this.renderer.toneMappingExposure = 1.12;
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

  private addLighting(): void {
    this.scene.add(new THREE.HemisphereLight(0xb8c8d8, 0x111a27, 2.1));
    const key = new THREE.DirectionalLight(0xe4edf4, 2.4);
    key.position.set(-4, 6, 8);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x82bbc3, 1.8);
    rim.position.set(5, -3, -5);
    this.scene.add(rim);
  }

  private createInstances(): void {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      (this.mesh.material as THREE.Material).dispose();
    }
    this.fins = generateShellInstances(this.mobileQuality);
    const material = new THREE.MeshStandardMaterial({
      color: 0xd0dbe2,
      metalness: 0.3,
      roughness: 0.46,
      emissive: 0x111b24,
      emissiveIntensity: 0.18,
    });
    this.mesh = new THREE.InstancedMesh(
      createTaperedFinGeometry(),
      material,
      this.fins.length,
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const slate = new THREE.Color(0x8294a5);
    const steel = new THREE.Color(0x627488);
    const cyan = new THREE.Color(0x83b9c1);
    const lavender = new THREE.Color(0x9e9ab1);

    this.fins.forEach((fin, index) => {
      this.mesh!.setColorAt(index, fin.isAccent
        ? index % 72 === 0 ? lavender : cyan
        : index % 2 ? slate : steel);
      this.fieldModel.calculateField(fin.basePos, 0, this.field);
      this.fieldModel.computeTargetQuaternion(this.field, fin.currentQuat);
      fin.targetQuat.copy(fin.currentQuat);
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
    if (event.pointerType !== "mouse" || this.reducedMotion || (event.target instanceof Element && event.target.closest(".hero-copy,a,button,input"))) {
      this.pointerActive = false;
      return;
    }
    const rect = this.container.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      this.pointerActive = false;
      return;
    }
    this.mouse.set(((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.mouse, this.camera);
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
    const mobile = width <= 520;
    if (width === this.width && height === this.height && mobile === this.mobileQuality) return;
    this.width = width;
    this.height = height;
    if (mobile !== this.mobileQuality && this.mesh) {
      this.mobileQuality = mobile;
      this.createInstances();
    } else {
      this.mobileQuality = mobile;
    }
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.15 : 1.6));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    const targetX = width > 520 ? 1.35 : 0;
    const halfWidth = 5.2 + targetX;
    const distance = Math.max(mobile ? 9.8 : 11.2, halfWidth / (Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect));
    this.camera.position.set(targetX + 2.2, 1.0, distance);
    this.camera.lookAt(targetX, 0, 0);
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
      // Camera motion changes only the viewing angle, not the sampled field.
      const targetX = this.width > 520 ? 1.35 : 0;
      this.camera.position.x = targetX + 2.2 + Math.sin(this.elapsed * 0.24) * 0.45;
      this.camera.lookAt(targetX, 0, 0);
      this.camera.updateMatrixWorld();
      this.fins.forEach((fin, index) => {
        pointerPosition(fin.basePos, this.pointerTarget, this.pointerActive && !this.reducedMotion, this.temp, this.direction);
        fin.currentPos.lerp(this.temp, 1 - Math.exp(-10 * dt));
        this.fieldModel.calculateField(fin.basePos, this.elapsed, this.field);
        this.fieldModel.computeTargetQuaternion(this.field, fin.targetQuat);
        fin.currentQuat.slerp(fin.targetQuat, 1 - Math.exp(-7 * dt));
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
    this.fins.forEach(fin => fin.currentPos.copy(fin.basePos));
    this.fins.forEach((fin, index) => {
      this.fieldModel.calculateField(fin.currentPos, this.elapsed, this.field);
      this.fieldModel.computeTargetQuaternion(this.field, fin.currentQuat);
      fin.targetQuat.copy(fin.currentQuat);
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

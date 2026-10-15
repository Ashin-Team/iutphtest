import * as THREE from "three";
import { DipoleFieldModel, type FinState } from "./field";
import { createTaperedFinGeometry, generateShellInstances } from "./geometry";
import type { KineticHeroInstance } from "./types";

export class KineticHeroEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private instancedMesh: THREE.InstancedMesh | null = null;
  private fieldModel: DipoleFieldModel;
  private finStates: FinState[] = [];
  
  private animationFrameId: number = 0;
  private lastTime: number = 0;
  private elapsed: number = 0;
  private frameCount: number = 0;
  private state: "running" | "paused" | "disposed" = "running";
  private userPaused: boolean = false;
  private isVisible: boolean = true;
  private reduceMotion: boolean = false;

  private raycaster = new THREE.Raycaster();
  private mousePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private mouseVec = new THREE.Vector2(-999, -999);
  private dummyObj = new THREE.Object3D();
  private tempVec = new THREE.Vector3();
  private tempField = new THREE.Vector3();
  private abortController = new AbortController();

  constructor(container: HTMLElement) {
    this.container = container;
    this.fieldModel = new DipoleFieldModel();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    this.camera.position.set(0, 1.8, 11.5);
    this.camera.lookAt(0, 0, 0);

    this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.canvas = document.createElement("canvas");
    this.canvas.className = "hero-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.canvas.tabIndex = 0;
    this.container.appendChild(this.canvas);

    this.initWebGL();
    this.initLighting();
    this.initInstances();
    this.setupEvents();
  }

  private initWebGL(): void {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      const isMobile = window.innerWidth <= 700;
      const maxDpr = isMobile ? 1.25 : 1.75;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
      this.updateSize();
    } catch (e) {
      console.warn("[KineticHero] WebGL initialization failed, keeping fallback visible.", e);
      this.renderer = null;
    }
  }

  private initLighting(): void {
    // Subtle, deep ambient light compatible with dark navy (#0e131e)
    const ambientLight = new THREE.AmbientLight(0x223044, 1.4);
    this.scene.add(ambientLight);

    // Primary cool directional key light
    const keyLight = new THREE.DirectionalLight(0xddeeff, 2.8);
    keyLight.position.set(5, 8, 6);
    this.scene.add(keyLight);

    // Cyan focal rim light for highlights
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 2.2);
    rimLight.position.set(-6, -3, -4);
    this.scene.add(rimLight);

    // Soft violet accent light
    const violetLight = new THREE.DirectionalLight(0x8f82db, 1.0);
    violetLight.position.set(0, -6, 5);
    this.scene.add(violetLight);
  }

  private initInstances(): void {
    const isMobile = window.innerWidth <= 700;
    this.finStates = generateShellInstances(isMobile);
    const geometry = createTaperedFinGeometry();

    // Standard metallic material with refined roughness
    const material = new THREE.MeshStandardMaterial({
      color: 0x4a5d78,
      metalness: 0.82,
      roughness: 0.32,
    });

    this.instancedMesh = new THREE.InstancedMesh(geometry, material, this.finStates.length);
    this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // Color instances: mostly cool metallic slate, with ~7% cyan highlights and ~3% soft violet
    const colorSlate = new THREE.Color(0x526682);
    const colorDeepSteel = new THREE.Color(0x354458);
    const colorCyan = new THREE.Color(0x56d8f5);
    const colorViolet = new THREE.Color(0x9d8ff5);

    for (let i = 0; i < this.finStates.length; i++) {
      const state = this.finStates[i];
      let instanceColor: THREE.Color;

      if (state.isAccent) {
        instanceColor = (i % 28 === 0) ? colorViolet : colorCyan;
      } else {
        instanceColor = (i % 2 === 0) ? colorSlate : colorDeepSteel;
      }
      this.instancedMesh.setColorAt(i, instanceColor);

      // Initial orientation along field
      this.fieldModel.calculateField(state.basePos, 0, this.tempField);
      this.fieldModel.computeTargetQuaternion(this.tempField, state.currentQuat);
      state.targetQuat.copy(state.currentQuat);

      this.dummyObj.position.copy(state.currentPos);
      this.dummyObj.quaternion.copy(state.currentQuat);
      this.dummyObj.scale.copy(state.scale);
      this.dummyObj.updateMatrix();
      this.instancedMesh.setMatrixAt(i, this.dummyObj.matrix);
    }

    if (this.instancedMesh.instanceColor) {
      this.instancedMesh.instanceColor.needsUpdate = true;
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.instancedMesh);
  }

  private setupEvents(): void {
    const signal = this.abortController.signal;

    // Pointer move inside canvas
    this.canvas.addEventListener("pointermove", (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.mouseVec.set(x, y);

      this.raycaster.setFromCamera(this.mouseVec, this.camera);
      const intersectionPoint = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.mousePlane, intersectionPoint)) {
        this.fieldModel.pointerWorldPos.copy(intersectionPoint);
        this.fieldModel.pointerActive = true;
      }
    }, { signal, passive: true });

    this.canvas.addEventListener("pointerleave", () => {
      this.fieldModel.pointerActive = false;
    }, { signal, passive: true });

    // Click on canvas triggers secondary interaction: dipole reversal / field morph
    this.canvas.addEventListener("click", () => {
      this.fieldModel.toggleDipoleOrientation();
    }, { signal });

    // Keyboard support: Enter / Space triggers dipole reversal when focused
    this.canvas.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.fieldModel.toggleDipoleOrientation();
      }
    }, { signal });

    // Resize handling
    const resizeObserver = new ResizeObserver(() => {
      this.updateSize();
    });
    resizeObserver.observe(this.container);

    // Intersection observer for lifecycle pausing
    const io = new IntersectionObserver(([entry]) => {
      this.isVisible = entry.isIntersecting;
      this.syncState();
    }, { threshold: 0.05 });
    io.observe(this.container);

    // Page visibility
    document.addEventListener("visibilitychange", () => {
      this.syncState();
    }, { signal });

    // System reduced motion preference change
    const reduceMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotionQuery.addEventListener("change", (e) => {
      this.reduceMotion = e.matches;
      if (this.reduceMotion) {
        this.userPaused = true;
      }
      this.syncState();
    }, { signal });

    // WebGL Context Loss and Restoral
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      console.warn("[KineticHero] WebGL Context Lost.");
      this.pause();
    }, { signal });

    this.canvas.addEventListener("webglcontextrestored", () => {
      console.info("[KineticHero] WebGL Context Restored.");
      this.initWebGL();
      this.initLighting();
      this.initInstances();
      this.resume();
    }, { signal });

    // Pagehide / Pageshow for BFCache support
    window.addEventListener("pagehide", (e) => {
      if (e.persisted) {
        this.pause();
      } else {
        this.dispose();
      }
    }, { signal });

    window.addEventListener("pageshow", () => {
      if (!this.userPaused) {
        this.resume();
      }
    }, { signal });

    // Wire container pause button if present
    const pauseBtn = this.container.querySelector<HTMLButtonElement>(".hero-pause-btn");
    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        if (this.userPaused) {
          this.userPaused = false;
          this.resume();
        } else {
          this.userPaused = true;
          this.pause();
        }
      }, { signal });
    }

    const mutationObserver = new MutationObserver(() => {
      if (!this.container.isConnected) {
        mutationObserver.disconnect();
        this.dispose();
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });
    signal.addEventListener("abort", () => mutationObserver.disconnect());
  }

  public updateSize(): void {
    if (!this.renderer) return;
    const width = this.container.clientWidth || 480;
    const height = this.container.clientHeight || 480;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  public start(): void {
    if (this.userPaused || this.reduceMotion) {
      this.state = "paused";
      this.container.dataset.motion = "paused";
      this.updatePauseButtonUi(this.userPaused);
      this.renderStaticFrame();
      return;
    }
    this.state = "running";
    this.container.dataset.motion = "running";
    this.updatePauseButtonUi(false);
    this.lastTime = performance.now();
    this.animationFrameId = requestAnimationFrame(this.tick);
  }

  public pause(): void {
    if (this.state === "disposed") return;
    this.state = "paused";
    this.container.dataset.motion = "paused";
    this.updatePauseButtonUi(true);
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = 0;
    }
  }

  public resume(): void {
    if (this.state === "disposed" || this.userPaused || !this.isVisible || document.hidden || this.reduceMotion) {
      return;
    }
    this.state = "running";
    this.container.dataset.motion = "running";
    this.updatePauseButtonUi(false);
    this.lastTime = performance.now();
    if (!this.animationFrameId) {
      this.animationFrameId = requestAnimationFrame(this.tick);
    }
  }

  private syncState(): void {
    const shouldRun = this.isVisible && !document.hidden && !this.userPaused && !this.reduceMotion;
    if (shouldRun && this.state !== "running") {
      this.resume();
    } else if (!shouldRun && this.state === "running") {
      this.pause();
    }
  }

  private updatePauseButtonUi(isPaused: boolean): void {
    const pauseBtn = this.container.querySelector<HTMLButtonElement>(".hero-pause-btn");
    if (pauseBtn) {
      pauseBtn.setAttribute("aria-pressed", String(isPaused));
      pauseBtn.setAttribute("aria-label", isPaused ? "ادامه حرکت مجسمه سینتیک" : "توقف حرکت مجسمه سینتیک");
      pauseBtn.title = isPaused ? "ادامه حرکت" : "توقف حرکت";
    }
  }

  private renderStaticFrame(): void {
    if (this.renderer && this.instancedMesh) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private tick = (): void => {
    if (!this.container.isConnected) {
      this.dispose();
      return;
    }
    if (this.state !== "running") return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05); // clamp delta
    this.lastTime = now;
    this.elapsed += dt;
    this.frameCount++;
    this.container.dataset.tick = String(this.frameCount);

    this.fieldModel.update(dt, this.elapsed);

    // Initial reveal curve: smoothly expands from compact nucleus over ~1200ms
    const revealFactor = Math.min(1.0, this.elapsed / 1.25);
    const revealEase = 1 - Math.pow(1 - revealFactor, 3); // cubic ease out

    if (this.instancedMesh) {
      for (let i = 0; i < this.finStates.length; i++) {
        const fin = this.finStates[i];

        // 1. Position: reveal expansion + spring return to shell base
        const targetX = fin.basePos.x * revealEase;
        const targetY = fin.basePos.y * revealEase;
        const targetZ = fin.basePos.z * revealEase;

        // Pointer proximity deflection with spring return
        let dx = targetX - fin.currentPos.x;
        let dy = targetY - fin.currentPos.y;
        let dz = targetZ - fin.currentPos.z;

        if (this.fieldModel.pointerActive) {
          const distToPtr = fin.currentPos.distanceTo(this.fieldModel.pointerWorldPos);
          if (distToPtr < 3.5) {
            const push = (3.5 - distToPtr) * 0.15;
            this.tempVec.subVectors(fin.currentPos, this.fieldModel.pointerWorldPos).normalize();
            fin.velocity.addScaledVector(this.tempVec, push * dt * 8.0);
          }
        }

        // Spring-damper integration
        fin.velocity.x += dx * 14.0 * dt;
        fin.velocity.y += dy * 14.0 * dt;
        fin.velocity.z += dz * 14.0 * dt;
        fin.velocity.multiplyScalar(0.88); // damping

        fin.currentPos.x += fin.velocity.x * dt;
        fin.currentPos.y += fin.velocity.y * dt;
        fin.currentPos.z += fin.velocity.z * dt;

        // 2. Orientation: calculate local field vector and slerp quaternion
        this.fieldModel.calculateField(fin.currentPos, this.elapsed, this.tempField);
        this.fieldModel.computeTargetQuaternion(this.tempField, fin.targetQuat);
        fin.currentQuat.slerp(fin.targetQuat, Math.min(1.0, dt * 6.5));

        // 3. Update instanced matrix
        this.dummyObj.position.copy(fin.currentPos);
        this.dummyObj.quaternion.copy(fin.currentQuat);
        this.dummyObj.scale.copy(fin.scale).multiplyScalar(0.75 + 0.25 * revealEase);
        this.dummyObj.updateMatrix();

        this.instancedMesh.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.instancedMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
    }

    this.animationFrameId = requestAnimationFrame(this.tick);
  };

  public dispose(): void {
    this.state = "disposed";
    this.container.dataset.motion = "disposed";
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = 0;
    }
    this.abortController.abort();
    if (this.instancedMesh) {
      this.instancedMesh.geometry.dispose();
      if (Array.isArray(this.instancedMesh.material)) {
        this.instancedMesh.material.forEach((m) => m.dispose());
      } else {
        this.instancedMesh.material.dispose();
      }
      this.scene.remove(this.instancedMesh);
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }

  public toInstance(): KineticHeroInstance {
    return {
      mount: (target: HTMLElement) => {},
      pause: () => this.pause(),
      resume: () => this.resume(),
      dispose: () => this.dispose(),
      getState: () => this.state,
      getFrameTick: () => this.frameCount,
    };
  }
}

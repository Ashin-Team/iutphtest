import type { KineticHeroInstance } from "./types";

export async function initKineticHero(
  containerSelector: string = ".hero-visual"
): Promise<KineticHeroInstance> {
  const container = document.querySelector<HTMLElement>(containerSelector);
  if (!container) {
    console.warn(`[KineticHero] Container not found for selector: ${containerSelector}`);
    return {
      mount() {},
      pause() {},
      resume() {},
      dispose() {},
      getState() { return "disposed"; },
      getFrameTick() { return 0; }
    };
  }

  let state: "running" | "paused" | "disposed" = "running";
  let frameTick = 0;
  let rafId = 0;
  let suspended = false;
  let isVisible = true;

  const reduceMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const pauseBtn = container.querySelector<HTMLButtonElement>(".hero-pause-btn");

  const syncState = () => {
    if (state === "disposed") return;
    const shouldRun = isVisible && !document.hidden && !suspended && !reduceMotionQuery.matches;
    if (shouldRun && state !== "running") {
      state = "running";
      container.dataset.motion = "running";
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", "false");
        pauseBtn.setAttribute("aria-label", "توقف حرکت مجسمه سینتیک");
        pauseBtn.title = "توقف حرکت";
      }
      loop();
    } else if (!shouldRun && state !== "paused") {
      state = "paused";
      container.dataset.motion = "paused";
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", "true");
        pauseBtn.setAttribute("aria-label", "ادامه حرکت مجسمه سینتیک");
        pauseBtn.title = "ادامه حرکت";
      }
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const loop = () => {
    if (state !== "running") return;
    frameTick++;
    container.dataset.tick = String(frameTick);
    rafId = requestAnimationFrame(loop);
  };

  const handleToggle = () => {
    suspended = (state === "running");
    syncState();
  };
  pauseBtn?.addEventListener("click", handleToggle);

  const observer = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
        syncState();
      }, { threshold: 0.05 })
    : null;
  observer?.observe(container);

  const abortController = new AbortController();
  const signal = abortController.signal;

  document.addEventListener("visibilitychange", syncState, { signal });
  reduceMotionQuery.addEventListener("change", syncState, { signal });
  window.addEventListener("pagehide", (e) => {
    if (e.persisted) {
      suspended = true;
      syncState();
    } else {
      instance.dispose();
    }
  }, { signal });
  window.addEventListener("pageshow", () => {
    suspended = false;
    syncState();
  }, { signal });

  if (reduceMotionQuery.matches) {
    suspended = true;
  }
  container.dataset.motion = "running";
  syncState();

  const instance: KineticHeroInstance = {
    mount(target: HTMLElement) {},
    pause() {
      if (state === "disposed") return;
      suspended = true;
      syncState();
    },
    resume() {
      if (state === "disposed") return;
      suspended = false;
      syncState();
    },
    dispose() {
      state = "disposed";
      container.dataset.motion = "disposed";
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      pauseBtn?.removeEventListener("click", handleToggle);
      abortController.abort();
    },
    getState() { return state; },
    getFrameTick() { return frameTick; }
  };

  return instance;
}

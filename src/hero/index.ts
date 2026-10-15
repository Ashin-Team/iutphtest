import { KineticHeroEngine } from "./kineticHero";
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

  const engine = new KineticHeroEngine(container);
  engine.start();

  return engine.toInstance();
}

export type { KineticHeroInstance };

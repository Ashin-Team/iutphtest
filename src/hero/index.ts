import { KineticHeroEngine } from "./kineticHero";
import type { KineticHeroInstance } from "./types";

export async function initKineticHero(
  containerSelector: string = ".hero-visual"
): Promise<KineticHeroInstance> {
  const container = document.querySelector<HTMLElement>(containerSelector);
  if (!container) {
    throw new Error(`[KineticHero] Container not found for selector: ${containerSelector}`);
  }

  const engine = new KineticHeroEngine(container);
  return engine.toInstance();
}

export type { KineticHeroInstance };

export interface KineticHeroInstance {
  mount(container: HTMLElement): void;
  pause(): void;
  resume(): void;
  dispose(): void;
  getState(): 'running' | 'paused' | 'disposed';
  getFrameTick(): number;
}

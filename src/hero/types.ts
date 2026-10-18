export interface KineticHeroInstance {
  pause(): void;
  resume(): void;
  dispose(): void;
  getState(): 'loading' | 'running' | 'paused' | 'static' | 'context-lost' | 'disposed';
}

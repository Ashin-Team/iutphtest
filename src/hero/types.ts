export interface KineticHeroInstance {
  dispose(): void;
  getState(): 'loading' | 'running' | 'paused' | 'static' | 'context-lost' | 'disposed';
}

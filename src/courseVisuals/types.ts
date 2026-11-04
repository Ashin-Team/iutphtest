/**
 * Interface contract for course-specific scientific visualizations
 */

export type CourseVisualState =
  | "loading"
  | "running"
  | "paused"
  | "static"
  | "context-lost"
  | "disposed";

export interface CourseVisualScene {
  dispose(): void;
  getState(): CourseVisualState;
}

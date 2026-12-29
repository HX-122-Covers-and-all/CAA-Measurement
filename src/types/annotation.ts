import type { Vec3 } from './geometry';

/** A short note pinned to a point on the model or on the ground around it. */
export interface Annotation {
  id: string;
  text: string;
  /** Where it is pinned, in scene units. */
  point: Vec3;
}

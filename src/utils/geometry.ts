import type { Axis, Vec3 } from '@/types/geometry';
import type { MeasureMode } from '@/types/measurement';

const AXIS_INDEX: Record<Axis, number> = { x: 0, y: 1, z: 2 };

export function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function axisDelta(a: Vec3, b: Vec3, axis: Axis): number {
  const i = AXIS_INDEX[axis];
  return Math.abs(a[i] - b[i]);
}

/** Length of segment a→b in scene units, either straight-line or along one axis. */
export function segmentLength(a: Vec3, b: Vec3, mode: MeasureMode): number {
  return mode === 'euclidean' ? distance(a, b) : axisDelta(a, b, mode);
}

/**
 * Splits a→b into one leg per axis, walked Y then X then Z:
 * a → (a.x, b.y, a.z) → (b.x, b.y, a.z) → b. The legs and the direct a→b line form a right triangle.
 */
export function axisLegs(a: Vec3, b: Vec3): Record<Axis, [Vec3, Vec3]> {
  const afterY: Vec3 = [a[0], b[1], a[2]];
  const afterX: Vec3 = [b[0], b[1], a[2]];
  return { y: [a, afterY], x: [afterY, afterX], z: [afterX, b] };
}

/**
 * The segment that `mode` measures: a→b for straight-line, otherwise that axis's leg of the axis path
 * (the same leg the dashed guide uses).
 */
export function measuredSegment(a: Vec3, b: Vec3, mode: MeasureMode): [Vec3, Vec3] {
  if (mode === 'euclidean') return [a, b];
  return axisLegs(a, b)[mode];
}

/** The average of some points. */
export function centroid(points: readonly Vec3[]): Vec3 {
  const sum: Vec3 = [0, 0, 0];
  for (const p of points) {
    sum[0] += p[0];
    sum[1] += p[1];
    sum[2] += p[2];
  }
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

/** The points either side of `index` on a path, which give the path's direction there. */
export function neighbours(path: readonly Vec3[], index: number): [Vec3, Vec3] {
  return [path[Math.max(index - 1, 0)], path[Math.min(index + 1, path.length - 1)]];
}

export function midpoint(a: Vec3, b: Vec3): Vec3 {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}

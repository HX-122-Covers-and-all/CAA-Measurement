import type { Vec3 } from '@/types/geometry';
import type { SplineCurve } from '@/types/measurement';
import { polylineLength } from './entityMetrics';
import { distance, midpoint } from './geometry';

/** Straight pieces each point adds to the drawn and measured curve; enough that its length is exact to well under 0.1%. */
const STEPS_PER_POINT = 32;

/** Cubic once there are enough points for it, else as high as they allow. */
const degreeFor = (pointCount: number) => Math.min(3, pointCount - 1);

/** How many interior knots a curve with `pointCount` points (its ends and control points) has. */
export const knotCount = (pointCount: number) => pointCount - 1 - degreeFor(pointCount);

/** How much each point pulls on a B-spline with these interior knots at `t` (0 to 1, start to end). */
function weights(pointCount: number, knots: readonly number[], t: number): number[] {
  const result = Array<number>(pointCount).fill(0);
  if (t >= 1) {
    result[pointCount - 1] = 1;
    return result;
  }
  const degree = degreeFor(pointCount);
  const all = [...Array<number>(degree + 1).fill(0), ...knots, ...Array<number>(degree + 1).fill(1)];
  let span = degree;
  while (all[span + 1] <= t) span++;
  // Cox-de Boor: raise the degree one step at a time.
  const local = [1];
  for (let d = 1; d <= degree; d++) {
    let carried = 0;
    for (let i = 0; i < d; i++) {
      const right = all[span + i + 1];
      const left = all[span + i + 1 - d];
      const share = local[i] / (right - left);
      local[i] = carried + (right - t) * share;
      carried = (t - left) * share;
    }
    local.push(carried);
  }
  local.forEach((weight, i) => (result[span - degree + i] = weight));
  return result;
}

const blend = (points: readonly Vec3[], by: readonly number[]): Vec3 => {
  const sum: Vec3 = [0, 0, 0];
  points.forEach((point, i) => {
    for (let axis = 0; axis < 3; axis++) sum[axis] += by[i] * point[axis];
  });
  return sum;
};

/**
 * The curve from `a` to `b`, pulled by its control points in turn, as a polyline.
 *
 * It is a B-spline, as a SolidWorks style spline is: it leaves `a` heading for the first control point, arrives at `b`
 * from the last one, and is drawn towards those between without reaching them, so they sit off the curve.
 */
export function splineCurve(a: Vec3, { controls, knots }: SplineCurve, b: Vec3): Vec3[] {
  const points = [a, ...controls, b];
  const steps = STEPS_PER_POINT * points.length;
  const path: Vec3[] = [a];
  for (let step = 1; step < steps; step++) path.push(blend(points, weights(points.length, knots, step / steps)));
  path.push(b);
  return path;
}

/** Length along the curve, in scene units. */
export function splineLength(a: Vec3, spline: SplineCurve, b: Vec3): number {
  return polylineLength(splineCurve(a, spline, b));
}

/** Solves `matrix · x = values` for points `x`, by elimination with pivoting. Changes both arguments. */
function solve(matrix: number[][], values: Vec3[]): Vec3[] {
  const size = matrix.length;
  for (let column = 0; column < size; column++) {
    let pivot = column;
    for (let row = column + 1; row < size; row++) {
      if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) pivot = row;
    }
    [matrix[column], matrix[pivot]] = [matrix[pivot], matrix[column]];
    [values[column], values[pivot]] = [values[pivot], values[column]];
    for (let row = column + 1; row < size; row++) {
      const factor = matrix[row][column] / matrix[column][column];
      for (let i = column; i < size; i++) matrix[row][i] -= factor * matrix[column][i];
      for (let axis = 0; axis < 3; axis++) values[row][axis] -= factor * values[column][axis];
    }
  }
  for (let row = size - 1; row >= 0; row--) {
    for (let axis = 0; axis < 3; axis++) {
      for (let i = row + 1; i < size; i++) values[row][axis] -= matrix[row][i] * values[i][axis];
      values[row][axis] /= matrix[row][row];
    }
  }
  return values;
}

/**
 * The spline that passes through all of `clicks`, first to last, with a control point for each one between the ends.
 * Two clicks give a straight line with a control point halfway, so it can still be bent.
 */
export function fitSpline(clicks: readonly Vec3[]): SplineCurve {
  const through = clicks.filter((point, i) => i === 0 || distance(point, clicks[i - 1]) > 0);
  const last = through.length - 1;
  if (last < 2) return { controls: [midpoint(through[0], through[last])], knots: [] };

  // Where along the curve each click is. Going by the square root of the distances between clicks (centripetal spacing),
  // not the distances themselves, keeps the curve from swinging out in loops where some clicks are very close together.
  const reached = [0];
  for (let i = 1; i <= last; i++) reached.push(reached[i - 1] + Math.sqrt(distance(through[i - 1], through[i])));
  const at = reached.map((value) => value / reached[last]);
  // Each knot is the average of the clicks around it, so there is always exactly one curve through them all.
  const degree = degreeFor(through.length);
  const knots = Array.from({ length: knotCount(through.length) }, (_, i) => {
    const around = at.slice(i + 1, i + 1 + degree);
    return around.reduce((sum, value) => sum + value, 0) / degree;
  });

  const points = solve(
    at.map((t) => weights(through.length, knots, t)),
    through.map((point): Vec3 => [...point]),
  );
  return { controls: points.slice(1, -1), knots };
}

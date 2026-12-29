import { useMemo } from 'react';
import { useStores } from '@/hooks/useStores';
import type { Vec3 } from '@/types/geometry';
import { distance } from '@/utils/geometry';
import { Line } from './Line';

/** Length of one dash, gap, dot and gap, as a share of the model's radius. */
const PERIOD = 0.05;
/** Where the dash and the dot begin and end within one period. */
const MARKS = [
  [0, 0.6],
  [0.75, 0.85],
] as const;
/** A leg gets no more periods than this, however far its point has been dragged. */
const MAX_PERIODS = 200;

/** Thin dash-dot lines joining a spline's points in order, as CAD programs draw them. */
export function ControlPolygon({ points, color }: { points: readonly Vec3[]; color: string }) {
  const { model } = useStores();
  const period = model.boundingRadius * PERIOD;
  const marks = useMemo(() => {
    const ends: Vec3[] = [];
    for (let leg = 1; leg < points.length; leg++) {
      const [from, to] = [points[leg - 1], points[leg]];
      const count = Math.min(MAX_PERIODS, Math.max(1, Math.round(distance(from, to) / period)));
      const at = (s: number): Vec3 => [
        from[0] + s * (to[0] - from[0]),
        from[1] + s * (to[1] - from[1]),
        from[2] + s * (to[2] - from[2]),
      ];
      for (let i = 0; i < count; i++) {
        for (const [begin, end] of MARKS) ends.push(at((i + begin) / count), at((i + end) / count));
      }
    }
    return ends;
  }, [points, period]);

  return <Line segments points={marks} color={color} lineWidth={1.5} depthTest={false} renderOrder={997} />;
}

import { useMemo } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import type { Vec3 } from '@/types/geometry';
import { fitSpline, splineCurve } from '@/utils/spline';
import { Line } from './Line';
import { PointMarker } from './PointMarker';

interface SplinePreviewProps {
  a: Vec3;
  /** The points clicked after `a`. */
  more: readonly Vec3[];
  color: string;
}

/** A spline being placed: the points clicked so far, and the curve through them and on to where the pointer is. */
export const SplinePreview = observer(function SplinePreview({ a, more, color }: SplinePreviewProps) {
  const { viewer } = useStores();
  const next = viewer.hoverPoint;
  const path = useMemo(() => {
    const clicks = [a, ...more, ...(next ? [next] : [])];
    return splineCurve(a, fitSpline(clicks), clicks[clicks.length - 1]);
  }, [a, more, next]);
  return (
    <group>
      <Line points={path} color={color} lineWidth={2.5} transparent opacity={0.7} depthTest={false} renderOrder={998} />
      {[a, ...more].map((point, index) => (
        <PointMarker key={index} position={point} color={color} />
      ))}
    </group>
  );
});

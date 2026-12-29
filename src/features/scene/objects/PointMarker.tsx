import { Html } from '@react-three/drei';
import type { Vec3 } from '@/types/geometry';
import { HTML_PASS_THROUGH } from './htmlPassThrough';

interface PointMarkerProps {
  position: Vec3;
  color: string;
  /** White with a coloured rim, for a point that was worked out rather than clicked (a circle's centre). */
  hollow?: boolean;
}

export function PointMarker({ position, color, hollow }: PointMarkerProps) {
  return (
    <Html position={position} center style={HTML_PASS_THROUGH} zIndexRange={[90, 0]}>
      <span
        className="block size-3 rounded-full border-2 shadow"
        style={hollow ? { background: 'white', borderColor: color } : { background: color, borderColor: 'white' }}
      />
    </Html>
  );
}

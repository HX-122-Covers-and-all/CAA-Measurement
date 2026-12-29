import { Line } from './Line';
import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import type { Vec3 } from '@/types/geometry';
import type { Measurement } from '@/types/measurement';
import { circleOutline } from '@/utils/circle';
import { midpoint } from '@/utils/geometry';
import { measureColor } from '@/utils/measureColors';
import { DraggablePointMarker } from './DraggablePointMarker';
import { PointMarker } from './PointMarker';
import { SegmentLine } from './SegmentLine';
import { ValueLabel } from './ValueLabel';

/**
 * A circle (diameter) measurement in 3D: its three clicked points, which always stay visible, and once all three are
 * placed the circle through them, its centre, the full diameter line (or, set to Radius, the line from the centre to
 * the last point) and the label. When selected, each of the three points can be dragged over the model, and the circle
 * and its centre follow. The centre is worked out from the points, so it cannot be dragged itself.
 */
export const CircleObject = observer(function CircleObject({ measurement: m }: { measurement: Measurement }) {
  const { annotations, measurements, viewer } = useStores();
  const isSelected = measurements.isSelected(m.id);
  if (!m.visible) return null;

  const color = measureColor(m.colorIndex);
  const circle = measurements.circleOf(m);

  const points = m.circle?.points ?? [];

  if (!m.a || !m.b) {
    return (
      <group>
        {points.map((point, index) => (
          <PointMarker key={index} position={point} color={color} />
        ))}
      </group>
    );
  }

  const highlighted = isSelected && !viewer.isDragging;
  const outline = circle ? circleOutline(m.a, m.b, circle.normal) : [];
  // Diameter: the line right across, last point to the opposite rim. Radius: the line from the centre to the last point.
  const showRadius = m.circle?.radius === true;
  const opposite: Vec3 = showRadius ? m.a : [2 * m.a[0] - m.b[0], 2 * m.a[1] - m.b[1], 2 * m.a[2] - m.b[2]];

  return (
    <group>
      {outline.length >= 2 && (
        <group>
          <Line points={outline} color={color} lineWidth={3.5} depthTest={false} renderOrder={998} />
          {highlighted && (
            <Line points={outline} color="#ffffff" lineWidth={1.2} depthTest={false} renderOrder={999} />
          )}
        </group>
      )}
      {/* The measured line keeps its full colour when selected; only the outline gets the white core. */}
      <SegmentLine a={m.b} b={opposite} color={color} />
      <ValueLabel
        position={midpoint(m.a, m.b)}
        along={[m.a, m.b]}
        color={color}
        text={measurements.formatValue(m)}
        emphasized={isSelected}
        note={annotations.visible ? m.note : undefined}
      />
      <PointMarker position={m.a} color={color} hollow />
      {points.map((point, index) =>
        isSelected ? (
          <DraggablePointMarker
            key={index}
            target={{ kind: 'circlePoint', id: m.id, index }}
            position={point}
            color={color}
            title="Drag to change the circle"
          />
        ) : (
          <PointMarker key={index} position={point} color={color} />
        ),
      )}
    </group>
  );
});

import { useMemo } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import type { Measurement } from '@/types/measurement';
import { centroid, neighbours } from '@/utils/geometry';
import { measureColor } from '@/utils/measureColors';
import { splineCurve } from '@/utils/spline';
import { ControlPolygon } from './ControlPolygon';
import { DraggablePointMarker } from './DraggablePointMarker';
import { Line } from './Line';
import { PointMarker } from './PointMarker';
import { SplinePreview } from './SplinePreview';
import { ValueLabel } from './ValueLabel';

/**
 * A spline measurement in 3D: a smooth curve from its start to its end, pulled towards its control points. When
 * selected, all of its points can be dragged (the hollow control points set how it bends) and dash-dot lines join them.
 */
export const SplineObject = observer(function SplineObject({ measurement: m }: { measurement: Measurement }) {
  const { annotations, measurements, viewer } = useStores();
  const { a, b, spline } = m;
  const path = useMemo(() => (a && spline && b ? splineCurve(a, spline, b) : null), [a, spline, b]);
  const polygon = useMemo(() => (a && spline && b ? [a, ...spline.controls, b] : null), [a, spline, b]);
  if (!m.visible || !a) return null;

  const color = measureColor(m.colorIndex);
  if (!spline || !b || !path || !polygon) return <SplinePreview a={a} more={spline?.controls ?? []} color={color} />;

  const isSelected = measurements.isSelected(m.id);
  // Towards the end, so the label does not cover a lone control point when the curve is nearly flat.
  const labelIndex = Math.floor(path.length * 0.75);

  return (
    <group>
      {isSelected && <ControlPolygon points={polygon} color={color} />}
      <Line points={path} color={color} lineWidth={3.5} depthTest={false} renderOrder={998} />
      {isSelected && !viewer.isDragging && (
        <Line points={path} color="#ffffff" lineWidth={1.2} depthTest={false} renderOrder={999} />
      )}
      {/* On the outer side of the bend, where the curve does not come back under it. */}
      <ValueLabel
        position={path[labelIndex]}
        along={neighbours(path, labelIndex)}
        awayFrom={centroid(path)}
        color={color}
        text={measurements.formatValue(m)}
        emphasized={isSelected}
        note={annotations.visible ? m.note : undefined}
      />
      {isSelected ? (
        <>
          <DraggablePointMarker
            target={{ kind: 'measurement', id: m.id, end: 'a' }}
            position={a}
            color={color}
            title="Drag to move the start"
          />
          <DraggablePointMarker
            target={{ kind: 'measurement', id: m.id, end: 'b' }}
            position={b}
            color={color}
            title="Drag to move the end"
          />
          {spline.controls.map((control, index) => (
            <DraggablePointMarker
              key={index}
              target={{ kind: 'control', id: m.id, index }}
              position={control}
              color={color}
              hollow
              offModel
              title="Drag to bend the curve"
            />
          ))}
        </>
      ) : (
        <>
          <PointMarker position={a} color={color} />
          <PointMarker position={b} color={color} />
        </>
      )}
    </group>
  );
});

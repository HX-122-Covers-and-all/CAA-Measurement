import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import { midpoint } from '@/utils/geometry';
import { CALIBRATION_COLORS } from '@/utils/measureColors';
import { DraggablePointMarker } from './DraggablePointMarker';
import { SegmentLine } from './SegmentLine';
import { ValueLabel } from './ValueLabel';

/**
 * Draft calibration points A/B and the line between them, with the real length once there is one. Like every draggable
 * point, each shows a crosshair on hover and a magnifier while dragged.
 */
export const CalibrationGuides = observer(function CalibrationGuides() {
  const { calibration, workspace } = useStores();
  const { a, b } = calibration.draft;
  const length = calibration.parsedLength;

  return (
    <group>
      {a && b && <SegmentLine a={a} b={b} color={CALIBRATION_COLORS.a} highlighted />}
      {a && b && length !== null && (
        <ValueLabel
          position={midpoint(a, b)}
          along={[a, b]}
          color={CALIBRATION_COLORS.a}
          text={`${length} ${workspace.displayUnit}`}
        />
      )}
      {a && <DraggablePointMarker target={{ kind: 'calibration', end: 'a' }} position={a} color={CALIBRATION_COLORS.a} label="A" title="Drag to move point A" />}
      {b && <DraggablePointMarker target={{ kind: 'calibration', end: 'b' }} position={b} color={CALIBRATION_COLORS.b} label="B" title="Drag to move point B" />}
    </group>
  );
});

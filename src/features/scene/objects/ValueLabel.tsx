import { useRef } from 'react';
import { Html } from '@react-three/drei';
import { observer } from 'mobx-react-lite';
import { type Camera, type Object3D, Vector3 } from 'three';
import { useStores } from '@/hooks/useStores';
import type { Vec3 } from '@/types/geometry';
import { cn } from '@/utils/cn';
import { labelOffset, type ScreenVec } from '@/utils/labelPlacement';
import { HTML_PASS_THROUGH } from './htmlPassThrough';
import { NoteBubble } from './NoteBubble';

interface ValueLabelProps {
  /** The point on the line that the label belongs to; the label is drawn beside it. */
  position: Vec3;
  /** Two points giving the line's direction at `position`. */
  along: readonly [Vec3, Vec3];
  /** The label goes on the side of the line facing away from this point; above the line when not given. */
  awayFrom?: Vec3;
  color: string;
  text: string;
  emphasized?: boolean;
  /** The user's comment, shown under the value. */
  note?: string;
}

/** A measurement's value beside its line, never on it. It fades while a point is dragged, to show what is behind it. */
export const ValueLabel = observer(function ValueLabel({
  position,
  along: [from, to],
  awayFrom,
  color,
  text,
  emphasized = false,
  note,
}: ValueLabelProps) {
  const { viewer } = useStores();
  const tag = useRef<HTMLSpanElement>(null);

  // Html calls this every frame, so the label stays beside the line as the view turns.
  const placeBesideLine = (anchor: Object3D, camera: Camera, size: { width: number; height: number }) => {
    // `shift` is relative to `position`, which is the anchor's own origin.
    const project = (shift: Vec3) => {
      const point = new Vector3(...shift).applyMatrix4(anchor.matrixWorld).project(camera);
      return { x: ((point.x + 1) * size.width) / 2, y: ((1 - point.y) * size.height) / 2, inFront: point.z < 1 };
    };
    const at = project([0, 0, 0]);
    // A short step, because the line's far end may be behind the camera, where projecting it gives nonsense.
    const step = project([(to[0] - from[0]) / 100, (to[1] - from[1]) / 100, (to[2] - from[2]) / 100]);
    const other =
      awayFrom && project([awayFrom[0] - position[0], awayFrom[1] - position[1], awayFrom[2] - position[2]]);
    const avoid: ScreenVec | undefined = other?.inFront ? [other.x - at.x, other.y - at.y] : undefined;

    const tagSize: ScreenVec = [tag.current?.offsetWidth ?? 0, tag.current?.offsetHeight ?? 0];
    const [x, y] = labelOffset([step.x - at.x, step.y - at.y], tagSize, avoid);
    return [at.x + x, at.y + y];
  };

  return (
    <Html position={position} center style={HTML_PASS_THROUGH} zIndexRange={[80, 0]} calculatePosition={placeBesideLine}>
      <span
        ref={tag}
        className={cn(
          'block rounded-md border bg-white/90 px-1.5 py-0.5 text-[13px] font-semibold whitespace-nowrap tabular-nums shadow-sm',
          'transition-opacity duration-150',
          emphasized && 'border-2',
          viewer.isDragging && 'opacity-25',
        )}
        style={{ color, borderColor: color }}
      >
        {text}
      </span>
      {/* Out of the flow, so the value stays centred on its position. */}
      {note && <NoteBubble text={note} tail="up" className="absolute top-full left-1/2 mt-3.5 -translate-x-1/2" />}
    </Html>
  );
});

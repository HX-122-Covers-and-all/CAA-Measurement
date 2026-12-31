import { Html } from '@react-three/drei';
import type { LucideIcon } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import type { ComponentType, CSSProperties } from 'react';
import { useStores } from '@/hooks/useStores';
import type { Vec3 } from '@/types/geometry';
import type { DragTarget } from '@/types/workspace';
import { cn } from '@/utils/cn';
import { usePointDrag } from '../hooks/usePointDrag';
import { CrosshairIcon } from './CrosshairIcon';
import { /* AreaLoupe, */ PointLoupe } from './PointLoupe';

export interface DragHandleProps {
  target: DragTarget;
  position: Vec3;
  color: string;
  label?: string;
  icon?: LucideIcon;
  square?: boolean;
  hollow?: boolean;
  compact?: boolean;
  /** Not on the model, so no magnifier while dragging. */
  offModel?: boolean;
  title?: string;
  hoverIcon?: ComponentType<{ className?: string }>;
}

export const DragHandle = observer(function DragHandle({
  target,
  position,
  color,
  label,
  icon: Icon,
  square,
  hollow,
  compact,
  offModel,
  title,
  hoverIcon,
}: DragHandleProps) {
  const { viewer } = useStores();
  const onPointerDown = usePointDrag(target, position);
  const isPoint = !Icon && !square;
  const HoverIcon = hoverIcon ?? (isPoint ? CrosshairIcon : undefined);
  const dragged = viewer.drag?.target;
  const isDragged = isPoint && !!dragged && JSON.stringify(dragged) === JSON.stringify(target);
  // Colour is a CSS variable so hover classes can override it
  const bareOnHover = !!HoverIcon && !Icon && !hollow;

  return (
    <>
    {isDragged && !offModel && (
      <>
        <PointLoupe point={position} />
        {/* Left side preview, switched off for now. */}
        {/* <AreaLoupe point={position} /> */}
      </>
    )}
    <Html position={position} center zIndexRange={hollow ? [96, 0] : [100, 0]}>
      <span
        role="presentation"
        title={title}
        draggable={false}
        onPointerDown={onPointerDown}
        onDragStart={(event) => event.preventDefault()}
        className={cn(
          'group flex items-center justify-center font-semibold shadow-md',
          compact ? 'border-2 text-[10px]' : 'border-[3px] text-[11px]',
          'transition-transform select-none hover:scale-125',
          isPoint ? 'cursor-none' : 'cursor-default',
          square ? 'rounded-md' : 'rounded-full',
          label || Icon ? (compact ? 'size-5' : 'size-6') : compact ? 'size-3.5' : 'size-4',
          hollow ? 'bg-white' : 'border-white text-white',
          bareOnHover &&
            'bg-(--marker) hover:scale-100 hover:border-transparent hover:bg-transparent hover:text-(--marker) hover:shadow-none',
        )}
        style={
          hollow
            ? { borderColor: color, color }
            : bareOnHover
              ? ({ '--marker': color } as CSSProperties)
              : { background: color }
        }
      >
        {Icon ? (
          <Icon aria-hidden className={compact ? 'size-3' : 'size-3.5'} />
        ) : HoverIcon ? (
          <>
            <span className="group-hover:hidden">{label}</span>
            <HoverIcon
              className={cn(
                'hidden shrink-0 group-hover:block',
                bareOnHover ? (compact ? 'size-6' : 'size-8') : compact ? 'size-3' : 'size-3.5',
              )}
            />
          </>
        ) : (
          label
        )}
      </span>
    </Html>
    </>
  );
});

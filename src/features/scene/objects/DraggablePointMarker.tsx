import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import { DragHandle, type DragHandleProps } from './DragHandle';
import { PointMarker } from './PointMarker';

export const DraggablePointMarker = observer(function DraggablePointMarker(props: DragHandleProps) {
  const { project } = useStores();
  if (project.isViewOnly) {
    return props.icon || props.hollow ? null : <PointMarker position={props.position} color={props.color} />;
  }
  return <DragHandle {...props} />;
});

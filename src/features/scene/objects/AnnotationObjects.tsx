import { Html } from '@react-three/drei';
import { X } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import { HTML_PASS_THROUGH } from './htmlPassThrough';
import { NoteInput } from './NoteInput';
import { NoteBubble } from './NoteBubble';
import { ABOVE_POINT, NOTE_COLOR } from './noteStyle';
import { PointMarker } from './PointMarker';

/** Every note in the 3D view, and the field for the one being added or changed. Clicking a note edits it; its ✕ deletes it. */
export const AnnotationObjects = observer(function AnnotationObjects() {
  const { annotations, viewer, workspace } = useStores();
  // While points are placed or dragged, notes must not catch the pointer.
  const passThrough = workspace.isPlacingPoint || viewer.isDragging;

  return (
    <group>
      {annotations.visible &&
        annotations.items.map(({ id, text, point }) =>
          annotations.editingId === id ? (
            <NoteInput
              key={id}
              position={point}
              initial={text}
              onSave={annotations.finishEditing}
              onCancel={annotations.cancel}
              onDelete={() => annotations.remove(id)}
            />
          ) : (
            <group key={id}>
              <PointMarker position={point} color={NOTE_COLOR} />
              <Html position={point} style={HTML_PASS_THROUGH} zIndexRange={[85, 0]}>
                <div className={`group w-max ${ABOVE_POINT}`} onPointerDown={(event) => event.stopPropagation()}>
                  <button
                    type="button"
                    title="Click to edit"
                    onClick={() => annotations.startEditing(id)}
                    className={`block cursor-pointer ${passThrough ? 'pointer-events-none' : 'pointer-events-auto'}`}
                  >
                    <NoteBubble text={text} />
                  </button>
                  {!passThrough && (
                    // While it is not shown it takes no clicks, so a tap on the corner of a note cannot delete it.
                    <button
                      type="button"
                      title="Delete annotation"
                      aria-label={`Delete annotation: ${text}`}
                      onClick={() => annotations.remove(id)}
                      className="pointer-events-none absolute -top-2.5 -right-2.5 flex size-6 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-red-700 opacity-0 shadow-md group-hover:pointer-events-auto group-hover:opacity-100 hover:bg-red-50 focus-visible:pointer-events-auto focus-visible:opacity-100"
                    >
                      <X aria-hidden className="size-3.5" />
                    </button>
                  )}
                </div>
              </Html>
            </group>
          ),
        )}
      {annotations.draftPoint && (
        <NoteInput position={annotations.draftPoint} onSave={annotations.finishAdding} onCancel={annotations.cancel} />
      )}
    </group>
  );
});

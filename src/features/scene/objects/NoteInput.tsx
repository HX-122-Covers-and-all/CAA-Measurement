import { useEffect, useRef } from 'react';
import { Html } from '@react-three/drei';
import { Trash2 } from 'lucide-react';
import type { Vec3 } from '@/types/geometry';
import { BubbleTail } from './NoteBubble';
import { ABOVE_POINT, NOTE_COLOR } from './noteStyle';
import { PointMarker } from './PointMarker';

interface NoteInputProps {
  position: Vec3;
  initial?: string;
  onSave: (text: string) => void;
  onCancel: () => void;
  /** Deletes the note being changed; a new one has nothing to delete. */
  onDelete?: () => void;
}

/** Types a note in place: Enter or clicking away saves it, Esc drops the change. */
export function NoteInput({ position, initial = '', onSave, onCancel, onDelete }: NoteInputProps) {
  return (
    <>
      <PointMarker position={position} color={NOTE_COLOR} />
      <Html position={position} zIndexRange={[130, 120]}>
        <NoteField initial={initial} onSave={onSave} onCancel={onCancel} onDelete={onDelete} />
      </Html>
    </>
  );
}

function NoteField({ initial, onSave, onCancel, onDelete }: Omit<NoteInputProps, 'position'>) {
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // The overlay is not in position yet: scrolling to it would shift the page.
    input.current?.focus({ preventScroll: true });
    input.current?.select();
  }, []);

  // Clicking anywhere else saves. Not left to the blur event, which also fires when the overlay is re-attached.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const field = input.current;
      if (field && !container.current?.contains(event.target as Node)) onSave(field.value);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [onSave]);

  return (
    <div
      ref={container}
      className={`flex w-max items-center gap-1.5 ${ABOVE_POINT}`}
      // Selecting text must not turn the camera.
      onPointerDown={(event) => event.stopPropagation()}
      onBlur={(event) => {
        const field = input.current;
        if (!field || event.currentTarget.contains(event.relatedTarget)) return;
        // Tabbed on to something else.
        if (event.relatedTarget) return onSave(field.value);
        // Html takes its element out and puts it back while it mounts, which drops the focus: take it back.
        window.setTimeout(() => {
          if (field.isConnected && document.activeElement === document.body) field.focus({ preventScroll: true });
        });
      }}
    >
      <input
        ref={input}
        aria-label="Annotation text"
        placeholder="Type a note, then Enter"
        defaultValue={initial}
        maxLength={200}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) onSave(event.currentTarget.value);
          if (event.key === 'Escape') onCancel();
        }}
        className="block h-9 w-56 rounded-xl border-2 border-blue-700 bg-white px-3.5 text-[13px] font-medium text-gray-900 shadow-lg outline-none ring-4 ring-blue-700/20 placeholder:text-gray-500"
      />
      {onDelete && (
        <button
          type="button"
          title="Delete annotation"
          aria-label="Delete annotation"
          onClick={onDelete}
          className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-red-700 shadow-lg hover:bg-red-50"
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      )}
      <BubbleTail />
    </div>
  );
}

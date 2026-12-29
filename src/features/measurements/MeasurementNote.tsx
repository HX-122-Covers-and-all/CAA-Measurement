import { useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { MessageSquarePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useStores } from '@/hooks/useStores';
import type { Measurement } from '@/types/measurement';

/** The optional note on a measurement: a button until one is wanted, then a text field whose ✕ removes the note. */
export const MeasurementNote = observer(function MeasurementNote({ measurement: m }: { measurement: Measurement }) {
  const { measurements } = useStores();
  const [isAdding, setIsAdding] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  if (!m.note && !isAdding) {
    return (
      <Button
        size="sm"
        icon={MessageSquarePlus}
        aria-label={`Add annotation to ${m.name}`}
        className="w-full"
        onClick={() => setIsAdding(true)}
      >
        Add annotation
      </Button>
    );
  }

  const remove = () => {
    // Emptied first, so that the field losing focus as it closes has no text to save.
    if (input.current) input.current.value = '';
    measurements.setNote(m.id, '');
    setIsAdding(false);
  };

  return (
    <div
      className="relative"
      onBlur={(event) => {
        // Left without text: back to the button.
        if (!event.currentTarget.contains(event.relatedTarget)) setIsAdding(false);
      }}
    >
      <input
        ref={input}
        // A new default after undo.
        key={m.note ?? ''}
        aria-label={`Annotation on ${m.name}`}
        placeholder="Type a note, then Enter"
        defaultValue={m.note}
        autoFocus={!m.note}
        maxLength={200}
        onBlur={(event) => measurements.setNote(m.id, event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.currentTarget.value = m.note ?? '';
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
        className="h-9 w-full rounded-md border border-gray-300 bg-white pr-9 pl-2.5 text-sm outline-none placeholder:text-gray-500 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
      />
      <IconButton
        icon={X}
        label={`Remove annotation from ${m.name}`}
        size="sm"
        className="absolute top-0.5 right-0.5"
        // Keeps the focus in the field, which would otherwise save the typed text just before it is removed.
        onMouseDown={(event) => event.preventDefault()}
        onClick={remove}
      />
    </div>
  );
});

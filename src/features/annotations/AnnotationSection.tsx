import { useId, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { ChevronUp, Trash2 } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';

/**
 * The notes pinned in the 3D view, at the bottom of the panel: a list to edit or delete each one, closed at first.
 * Adding one and showing or hiding them all are in the bar beside the 3D view (MeasurementToolRail).
 */
export const AnnotationSection = observer(function AnnotationSection() {
  const { annotations } = useStores();
  const { items } = annotations;
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();

  return (
    <section aria-label="Annotations" className="flex max-h-[60%] shrink-0 flex-col border-t border-gray-200">
      <h2 className="shrink-0 px-4 pt-3 pb-2">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          onClick={() => setIsOpen(!isOpen)}
          className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-1 text-base font-semibold hover:bg-gray-50"
        >
          Annotations
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">{items.length}</span>
          <ChevronUp
            aria-hidden
            className={cn('mr-1.5 ml-auto size-[18px] text-gray-600 transition-transform', isOpen && 'rotate-180')}
          />
        </button>
      </h2>
      {isOpen && (
        <div id={listId} className="flex min-h-0 flex-col border-t border-gray-200">
          {items.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-600">No annotations yet</p>
          ) : (
            <ul className="flex min-h-0 flex-col gap-1 overflow-y-auto p-3">
              {items.map(({ id, text }) => (
                <li key={id} className="flex shrink-0 items-center gap-1 rounded-xl p-1.5 hover:bg-gray-50">
                  <button
                    type="button"
                    title={`${text} (click to edit)`}
                    onClick={() => annotations.startEditing(id)}
                    className="flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-1.5 text-left"
                  >
                    <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-blue-700" />
                    <span className="flex-1 truncate text-sm font-medium">{text}</span>
                  </button>
                  <IconButton
                    icon={Trash2}
                    label={`Delete annotation: ${text}`}
                    size="sm"
                    className="text-red-700 hover:text-red-500"
                    onClick={() => annotations.remove(id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
});

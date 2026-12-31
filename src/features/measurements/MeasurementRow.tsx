import { useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useStores } from '@/hooks/useStores';
import type { Measurement } from '@/types/measurement';
import { cn } from '@/utils/cn';
import { measureColor } from '@/utils/measureColors';
import { AxisSwitch } from './AxisSwitch';
import { CircleControls } from './CircleControls';
import { SliceControls } from './SliceControls';

/** A click waits this long before it opens or closes the row, so a double click can rename it instead. */
const DOUBLE_CLICK_MS = 250;

function placingPrompt(m: Measurement): string {
  if (m.kind === 'circle') {
    return `Click point ${(m.circle?.points.length ?? 0) + 1} of 3 on the circle…`;
  }
  if (m.kind === 'spline' && m.a) return m.spline ? 'Click more points, right-click to finish' : 'Click the next point…';
  return m.a ? 'Click the end point…' : 'Click the start point…';
}

export const MeasurementRow = observer(function MeasurementRow({ measurement: m }: { measurement: Measurement }) {
  const { measurements, project } = useStores();
  const canEdit = !project.isViewOnly;
  const color = measureColor(m.colorIndex);
  const isPlacing = measurements.placingId === m.id;
  const isSelected = measurements.isSelected(m.id);
  const isRenaming = measurements.renamingId === m.id;
  const clickTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(clickTimer.current), []);

  // Opening a row closes the one above it, which would move this row out from under the second click of a double click.
  const handleClick = (clicks: number) => {
    window.clearTimeout(clickTimer.current);
    // Keyboard "clicks" (0) can't be double clicks.
    if (clicks === 0) measurements.toggleSelected(m.id);
    else if (clicks === 1) {
      clickTimer.current = window.setTimeout(() => measurements.toggleSelected(m.id), DOUBLE_CLICK_MS);
    }
  };

  if (isPlacing) {
    return (
      <li className="flex items-center gap-3 rounded-xl border border-dashed border-blue-400 py-1.5 pr-2 pl-3">
        <span aria-hidden className="size-2.5 shrink-0 rounded-[3px] border-2" style={{ borderColor: color }} />
        <span className="flex flex-1 flex-col">
          <span className="text-sm font-medium">{m.name}</span>
          <span className="text-xs text-blue-700">{placingPrompt(m)}</span>
        </span>
        <Button variant="ghost" size="sm" onClick={measurements.cancelPlacing}>
          Cancel
        </Button>
      </li>
    );
  }

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-xl border p-1.5',
        isSelected ? 'border-blue-200 bg-blue-50/60' : 'border-transparent hover:bg-gray-50',
        !m.visible && 'opacity-60',
      )}
    >
      <div className="flex items-center gap-1">
        {isRenaming ? (
          <input
            aria-label="Measurement name"
            defaultValue={m.name}
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            onBlur={(event) => measurements.finishRename(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
              if (event.key === 'Escape') measurements.cancelRename();
            }}
            className="h-9 min-w-0 flex-1 rounded-md border border-blue-600 px-2 text-sm outline-none ring-4 ring-blue-100"
          />
        ) : (
          <button
            type="button"
            aria-expanded={isSelected}
            title={canEdit ? `${m.name} (double-click or F2 to rename)` : m.name}
            aria-keyshortcuts={canEdit ? 'F2' : undefined}
            onClick={(event) => handleClick(event.detail)}
            onDoubleClick={() => canEdit && measurements.startRename(m.id)}
            onKeyDown={(event) => {
              if (event.key === 'F2' && canEdit) measurements.startRename(m.id);
            }}
            className="flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-1.5 text-left"
          >
            <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />
            <span className="flex-1 truncate text-sm font-medium">{m.name}</span>
            <span className="text-sm font-semibold tabular-nums">{measurements.formatValue(m)}</span>
          </button>
        )}
        <IconButton
          icon={m.visible ? Eye : EyeOff}
          label={m.visible ? `Hide ${m.name}` : `Show ${m.name}`}
          size="sm"
          onClick={() => measurements.toggleVisible(m.id)}
        />
        {canEdit && (
          <IconButton
            icon={Trash2}
            label={`Delete ${m.name}`}
            size="sm"
            className="text-red-700 hover:text-red-500"
            onClick={() => measurements.remove(m.id)}
          />
        )}
      </div>
      {isSelected && (
        <fieldset disabled={!canEdit} className="min-w-0">
          {m.kind === 'slice' ? (
          <SliceControls measurement={m} />
        ) : m.kind === 'circle' ? (
          <CircleControls measurement={m} />
        ) : m.kind === 'spline' ? null : ( // only one length, already shown above
          <AxisSwitch measurement={m} />
        )}
        </fieldset>
      )}
    </li>
  );
});

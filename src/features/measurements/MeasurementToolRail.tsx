import { Diameter, Ruler, Spline, type LucideIcon } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import type { MeasurementKind } from '@/types/measurement';
import { cn } from '@/utils/cn';

/**
 * Small vertical bar under the render mode switch (top-right of the 3D view) that starts a new measurement: icons only, with the name shown on
 * hover or keyboard focus. The kind being placed is highlighted; choosing another one replaces it until it is finished.
 */
export const MeasurementToolRail = observer(function MeasurementToolRail() {
  const { measurements } = useStores();
  const tools: { kind: MeasurementKind; label: string; icon: LucideIcon; start: () => void }[] = [
    { kind: 'line', label: 'Straight', icon: Ruler, start: measurements.startNew },
    { kind: 'circle', label: 'Diameter', icon: Diameter, start: measurements.startNewCircle },
    { kind: 'spline', label: 'Spline', icon: Spline, start: measurements.startNewSpline },
  ];

  return (
    <div
      role="toolbar"
      aria-label="New measurement"
      aria-orientation="vertical"
      className="absolute top-[4.5rem] right-4 flex flex-col gap-0.5 rounded-xl border border-gray-200 bg-white p-1 shadow-md"
    >
      {tools.map(({ kind, label, icon: Icon, start }) => {
        const active = measurements.placing?.kind === kind;
        return (
          <button
            key={kind}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={start}
            className={cn(
              'group relative flex size-10 cursor-pointer items-center justify-center rounded-lg transition-colors',
              active ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900',
            )}
          >
            <Icon aria-hidden className="size-[18px]" />
            <span
              aria-hidden
              className="pointer-events-none absolute right-full mr-2.5 hidden rounded-md bg-gray-900 px-2 py-1 text-xs font-medium whitespace-nowrap text-white shadow-md group-hover:block group-focus-visible:block"
            >
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
});

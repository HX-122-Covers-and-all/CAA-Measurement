import { Diameter, Eye, EyeOff, MessageSquarePlus, Ruler, Spline, type LucideIcon } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';

/**
 * Small vertical bar under the render mode switch (top-right of the 3D view) that starts a new measurement or
 * annotation and shows or hides the annotations: icons only, with the name shown on hover or keyboard focus. The kind
 * being placed is highlighted; choosing another one replaces it until it is finished.
 */
export const MeasurementToolRail = observer(function MeasurementToolRail() {
  const { annotations, measurements } = useStores();
  const placing = measurements.placing?.kind;
  const tools: { label: string; icon: LucideIcon; active?: boolean; onClick: () => void }[] = [
    { label: 'Straight', icon: Ruler, active: placing === 'line', onClick: measurements.startNew },
    { label: 'Diameter', icon: Diameter, active: placing === 'circle', onClick: measurements.startNewCircle },
    { label: 'Spline', icon: Spline, active: placing === 'spline', onClick: measurements.startNewSpline },
    { label: 'Add annotation', icon: MessageSquarePlus, active: annotations.isPlacing, onClick: annotations.startAdding },
    // Not a pressed state: its name says what a click does.
    annotations.visible
      ? { label: 'Hide annotations', icon: Eye, onClick: annotations.toggleVisible }
      : { label: 'Show annotations', icon: EyeOff, onClick: annotations.toggleVisible },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Measure and annotate"
      aria-orientation="vertical"
      className="absolute top-[4.5rem] right-4 flex flex-col gap-0.5 rounded-xl border border-gray-200 bg-white p-1 shadow-md"
    >
      {tools.map(({ label, icon: Icon, active, onClick }) => {
        return (
          <button
            key={label}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={onClick}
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

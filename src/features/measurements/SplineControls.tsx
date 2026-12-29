import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import type { Measurement } from '@/types/measurement';

/** A selected spline's length along the curve (the value it reports), next to the straight distance between its ends. */
export const SplineControls = observer(function SplineControls({ measurement: m }: { measurement: Measurement }) {
  const { measurements } = useStores();
  const lengths = [
    { label: 'Along curve', value: measurements.formatValue(m) },
    { label: 'Straight', value: measurements.formatStraight(m) },
  ];

  return (
    <dl className="grid grid-cols-2 gap-1">
      {lengths.map(({ label, value }) => (
        <div key={label} className="rounded-lg bg-gray-100 px-2.5 py-1.5">
          <dt className="text-xs text-gray-600">{label}</dt>
          <dd className="text-sm font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
});

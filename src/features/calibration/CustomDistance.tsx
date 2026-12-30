import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import type { MeasureMode } from '@/types/measurement';

const METHODS: readonly { mode: MeasureMode; label: string }[] = [
  { mode: 'euclidean', label: 'Absolute' },
  { mode: 'y', label: 'Vertical' },
  { mode: 'x', label: 'Horizontal' },
  { mode: 'z', label: 'Depth' },
];

const FIELD =
  'h-10 w-full rounded-[10px] border border-slate-rule bg-white px-3 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-accent/15';

/** A length the user measured themselves, and which distance between A and B it is. */
export const CustomDistance = observer(function CustomDistance() {
  const { calibration } = useStores();

  return (
    <div className="grid grid-cols-2 gap-2">
      <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-medium whitespace-nowrap">
        Real distance A → B
        <input
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          value={calibration.lengthInput}
          onChange={(event) => calibration.setLengthInput(event.target.value)}
          className={FIELD}
        />
      </label>
      <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-medium">
        Scaling method
        <select
          value={calibration.draftMode}
          onChange={(event) => calibration.setDraftMode(event.target.value as MeasureMode)}
          className={`${FIELD} cursor-pointer`}
        >
          {METHODS.map(({ mode, label }) => (
            <option key={mode} value={mode}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
});

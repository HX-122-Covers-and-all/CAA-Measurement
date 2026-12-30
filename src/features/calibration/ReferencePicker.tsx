import { observer } from 'mobx-react-lite';
import { REFERENCES, referencesFor } from '@/config/products';
import { useStores } from '@/hooks/useStores';
import { referenceLength } from '@/stores/CalibrationStore';
import { cn } from '@/utils/cn';

/** Everyday objects with a known height, to set the scale without a tape measure. */
export const ReferencePicker = observer(function ReferencePicker() {
  const { calibration, workspace, project, meta } = useStores();
  const chosen = calibration.draftReference;
  const references = referencesFor(meta.get(project.runId).category, chosen === 'custom' ? null : chosen);

  return (
    <div className="flex flex-col gap-2">
      <span id="reference-label" className="text-[13px] font-medium">
        Reference Object Used
      </span>
      <div role="group" aria-labelledby="reference-label" className="grid grid-cols-2 gap-2">
        {references.map((id) => {
          const isChosen = chosen === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isChosen}
              onClick={() => calibration.chooseReference(id)}
              className={cn(
                'flex h-14 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-[10px] border px-3 text-left text-[13px] transition-colors',
                isChosen ? 'border-accent bg-accent-soft' : 'border-slate-rule bg-white hover:border-accent',
              )}
            >
              <span>{REFERENCES[id].name}</span>
              <span className="text-xs text-slate-muted">
                {referenceLength(id, workspace.displayUnit)} {workspace.displayUnit} high
              </span>
            </button>
          );
        })}
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[13px] font-medium">
        <input
          type="checkbox"
          checked={chosen === 'custom'}
          onChange={calibration.toggleCustom}
          className="size-[18px] shrink-0 cursor-pointer accent-accent"
        />
        Custom
      </label>
    </div>
  );
});

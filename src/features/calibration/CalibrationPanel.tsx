import { observer } from 'mobx-react-lite';
import { Link } from 'react-router';
import { UnitSelect } from '@/components/UnitSelect';
import { categoryLabel } from '@/config/products';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';
import { CalibrationPointRow } from './CalibrationPointRow';
import { CustomDistance } from './CustomDistance';
import { ReferencePicker } from './ReferencePicker';

const PRIMARY =
  'flex h-9 cursor-pointer items-center justify-center rounded-[10px] bg-accent px-4 text-[13px] font-medium text-white shadow-sm ' +
  'transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-[#c5cddf] disabled:shadow-none';
const SECONDARY =
  'flex h-9 cursor-pointer items-center justify-center rounded-[10px] border border-slate-rule bg-white px-3.5 text-[13px] hover:bg-accent-soft';

export const CalibrationPanel = observer(function CalibrationPanel() {
  const { calibration, workspace, project, meta, projectsPath } = useStores();
  const { category, style } = meta.get(project.runId);
  const product = [categoryLabel(category), style].filter(Boolean).join(' · ');
  const isSet = calibration.isDraftApplied;
  const bothPlaced = calibration.nextPoint === null;
  // Points on a level line have no height between them, and so on: nothing to scale by.
  const hasNoLength =
    bothPlaced && calibration.draftReference !== null && calibration.draftSceneLength(calibration.draftMode) === 0;

  return (
    <form
      className="flex min-h-0 flex-1 flex-col text-slate-ink"
      onSubmit={(event) => {
        event.preventDefault();
        workspace.applyCalibration();
      }}
    >
      <div className="flex flex-col gap-1.5 border-b border-slate-rule-soft px-5 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <h2 className="text-lg font-semibold">Set Calibration</h2>
            <span
              role="status"
              className={cn(
                'rounded px-2 py-[3px] text-xs font-medium',
                isSet ? 'bg-[#e7f6ee] text-[#15803d]' : 'bg-[#fdf3e1] text-[#b45309]',
              )}
            >
              {isSet ? 'Scale set' : calibration.isCalibrated ? 'Not applied' : 'Not set'}
            </span>
          </div>
          <UnitSelect />
        </div>
        {product && <p className="text-[13px] font-medium text-[#334155]">{product}</p>}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ol className="flex flex-col divide-y divide-[#edf0f7] border-b border-slate-rule-soft px-5 py-2">
          <CalibrationPointRow end="a" />
          <CalibrationPointRow end="b" />
        </ol>
        <div className="flex flex-col gap-3.5 p-5">
          {bothPlaced && <ReferencePicker />}
          {calibration.draftReference === 'custom' && <CustomDistance />}
          {hasNoLength && (
            <p role="alert" className="text-[13px] text-[#b42318]">
              Points A and B have no distance in this direction. Re-pick a point or choose another method.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-slate-rule-soft px-5 py-4">
        {calibration.isCalibrated && (
          <button type="button" onClick={workspace.cancelCalibration} className={isSet ? PRIMARY : SECONDARY}>
            {isSet ? 'Continue to measure' : 'Keep current scale'}
          </button>
        )}
        <div className="flex justify-end gap-2.5">
          <Link to={projectsPath} className={SECONDARY}>
            Back
          </Link>
          <button type="submit" disabled={!calibration.canApply} className={PRIMARY}>
            Apply scale
          </button>
        </div>
      </div>
    </form>
  );
});

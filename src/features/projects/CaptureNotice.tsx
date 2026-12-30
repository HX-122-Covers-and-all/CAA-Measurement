import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';

/** Says why videos cannot be uploaded right now; nothing when they can. */
export const CaptureNotice = observer(function CaptureNotice() {
  const { project } = useStores();
  if (project.captureAvailable) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
      <span role="status">
        {project.isCheckingHealth
          ? 'Checking video processing availability…'
          : (project.captureMessage ?? 'Video processing is unavailable.')}
      </span>
      {!project.isCheckingHealth && (
        <button type="button" onClick={project.checkHealth} className="shrink-0 cursor-pointer font-semibold underline">
          Check again
        </button>
      )}
    </div>
  );
});

import { Check } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { Button } from '@/components/ui/Button';
import { useStores } from '@/hooks/useStores';

export const CompleteControls = observer(function CompleteControls() {
  const { project } = useStores();

  if (project.isCompleted) {
    return (
      <>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#ddf3ef] px-3 text-[13px] font-semibold text-[#0f766e]">
          <Check aria-hidden strokeWidth={2.5} className="size-3.5" />
          Completed
        </span>
        {!project.isViewOnly && (
          <Button size="sm" loading={project.isCompleting} onClick={() => void project.reopen()}>
            Reopen
          </Button>
        )}
      </>
    );
  }
  if (!project.canComplete) return null;

  const blocker = project.completeBlocker;
  return (
    // A disabled button can't show its own tooltip
    <span title={blocker ?? 'Mark this project as complete'}>
      <Button
        size="sm"
        variant="primary"
        className="bg-[#0f766e] hover:bg-[#0b5f59] active:bg-[#0b5f59] disabled:bg-gray-200 disabled:text-gray-500 disabled:opacity-100 disabled:shadow-none"
        loading={project.isCompleting}
        disabled={blocker !== null}
        aria-label={blocker ? `Mark as complete. ${blocker}` : undefined}
        onClick={project.askToComplete}
      >
        Mark as complete
      </Button>
    </span>
  );
});

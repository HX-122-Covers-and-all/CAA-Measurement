import { House } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { Link } from 'react-router';
import { Spinner } from '@/components/ui/Spinner';
import { useStores } from '@/hooks/useStores';
import { SavedAgo } from './SavedAgo';
import { SaveStatus } from './SaveStatus';
import { StepIndicator } from './StepIndicator';
import { STEPS } from './steps';

/** Top bar while the model is loading and the scale is being set. Measuring has its own, `TopBar`. */
export const SetupTopBar = observer(function SetupTopBar() {
  const { project, workspace, projectsPath } = useStores();
  const isQuiet = !project.saveError && !project.isSaving && !project.hasUnsavedChanges;

  return (
    <header className="relative z-10 flex min-h-[52px] shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-slate-rule-soft bg-white px-4 text-slate-ink shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
        <Link
          to={projectsPath}
          aria-label="Go to projects dashboard"
          title="Projects dashboard"
          className="flex size-7 shrink-0 items-center justify-center rounded-[10px] text-[#334155] hover:bg-accent-soft"
        >
          <House aria-hidden className="size-[18px]" />
        </Link>
        <span aria-hidden className="text-[#9aa1ad]">
          /
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{project.name || 'Loading…'}</span>
          <span className="text-xs text-slate-muted md:hidden">
            Step {workspace.stepNumber} of {STEPS.length} · {STEPS[workspace.stepNumber - 1].label}
          </span>
        </span>
      </nav>

      <StepIndicator className="hidden md:flex" />

      <div className="flex items-center gap-4">
        {isQuiet && project.savedAt ? <SavedAgo savedAt={project.savedAt} /> : <SaveStatus className="hidden text-xs sm:flex" />}
        <button
          type="button"
          onClick={project.save}
          disabled={!project.canSave}
          className="flex h-8 cursor-pointer items-center gap-2 rounded-[10px] border border-slate-rule bg-white px-3.5 text-[13px] transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent disabled:pointer-events-none disabled:opacity-50"
        >
          {project.isSaving && <Spinner className="size-3.5" />}
          Save Progress
        </button>
      </div>
    </header>
  );
});

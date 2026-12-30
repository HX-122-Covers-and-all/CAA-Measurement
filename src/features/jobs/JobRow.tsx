import { ChevronRight } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';
import { formatDay, formatDuration } from '@/utils/format';
import { JOB_STEPS, type Job } from '@/utils/jobs';
import { JobDetails } from './JobDetails';
import { JOB_GRID } from './jobGrid';
import { JOB_LOOK } from './jobLook';
import { StateDot } from './StateDot';

export const JobRow = observer(function JobRow({ job }: { job: Job }) {
  const { jobs } = useStores();
  const isOpen = jobs.openId === job.id;
  const isLive = job.state === 'active' || job.state === 'stuck';
  const end = isLive ? jobs.now : job.finishedAt ? Date.parse(job.finishedAt) : null;
  const look = JOB_LOOK[job.state];
  const note =
    job.state === 'completed'
      ? job.total > 1
        ? `Video ${job.number} of ${job.total}`
        : 'All steps'
      : job.state === 'queued'
        ? 'Waiting to start'
        : job.step !== null
          ? JOB_STEPS[job.step].name
          : job.isReplaced
            ? 'Replaced by a newer video'
            : '';

  return (
    <li className="border-b border-[#ecedee]">
      <div className={cn(JOB_GRID, 'min-h-[58px] px-3 hover:bg-[#fafafa]')}>
        <button
          type="button"
          onClick={() => jobs.toggle(job)}
          aria-expanded={isOpen}
          className="flex h-[58px] min-w-0 cursor-pointer items-center gap-3 text-left"
        >
          <ChevronRight aria-hidden className={cn('size-4 shrink-0 text-ink-muted transition-transform', isOpen && 'rotate-90')} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-semibold">{job.id}</span>
            <span className="truncate text-[13px] text-ink-muted">
              {job.name} · {job.styleLabel}
            </span>
          </span>
        </button>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={cn('flex items-center gap-2 text-[13px]', job.state === 'failed' || job.state === 'stuck' ? 'font-semibold' : 'font-medium')}>
            <StateDot color={look.color} />
            {look.label}
          </span>
          {note && <span className="truncate pl-4 text-xs text-ink-muted">{note}</span>}
        </span>
        <span className="text-[13px] text-ink-muted">{formatDay(job.startedAt, true)}</span>
        <span className="text-[13px] text-ink-muted">{formatDay(job.finishedAt, true)}</span>
        <span className="text-[13px] text-ink-muted">{end === null ? '–' : formatDuration(end - Date.parse(job.startedAt))}</span>
      </div>
      {isOpen && <JobDetails job={job} />}
    </li>
  );
});

import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';
import { formatDay, formatDuration } from '@/utils/format';
import { JOB_STEPS, stepStates, type Job } from '@/utils/jobs';
import { STEP_GRID } from './jobGrid';
import { JOB_LOOK } from './jobLook';
import { StateDot } from './StateDot';

/** An open job: why it stopped, its steps and the project's other jobs. */
export const JobDetails = observer(function JobDetails({ job }: { job: Job }) {
  const { jobs, projects } = useStores();
  const history = jobs.historyOf(job.runId);
  const detail = projects.details[job.runId];

  let message = '';
  if (job.state === 'stuck') {
    message = `This job has been running for ${formatDuration(jobs.now - Date.parse(job.startedAt))}, much longer than usual.`;
  } else if (job.isReplaced) {
    message = 'This video could not be used. A newer one was uploaded.';
  } else if (job.state === 'failed') {
    const reason = (detail?.error ?? 'The video could not be used').replace(/([^.!?])$/, '$1.');
    const next = job.isFromForm
      ? 'This is final. The customer can send the form again, which makes a new project.'
      : 'A new job starts when a new video is uploaded.';
    message = `${reason} ${next}`;
  }

  return (
    <div className="mr-3 mb-4 ml-10 grid gap-8 rounded-lg bg-surface px-5 pt-4 pb-[18px] lg:grid-cols-[minmax(0,1fr)_292px]">
      <div className="min-w-0">
        {message && <p className="mb-3.5 text-[13px] leading-relaxed">{message}</p>}
        <div aria-hidden className={cn(STEP_GRID, 'border-b border-rule pb-2 text-xs font-semibold text-ink-muted')}>
          <span>Step</span>
          <span>Status</span>
        </div>
        <ol>
          {stepStates(job).map((state, index) => {
            const isCurrent = state === 'current';
            const label = {
              done: 'Completed',
              current: job.state === 'active' ? 'Running' : JOB_LOOK[job.state].label,
              waiting: 'Not started',
              unknown: 'Not reported',
            }[state];
            const color = state === 'done' ? JOB_LOOK.completed.color : isCurrent ? JOB_LOOK[job.state].color : '#d1d3d4';
            return (
              <li
                key={JOB_STEPS[index].name}
                className={cn(STEP_GRID, 'min-h-[34px] border-b border-rule-soft text-[13px]', state === 'done' || isCurrent ? 'text-[#404041]' : 'text-[#6d6e71]')}
              >
                <span className="font-semibold">{JOB_STEPS[index].name}</span>
                <span className="flex items-center gap-2 font-medium">
                  <StateDot color={color} />
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-xs font-semibold text-ink-muted">
          {history.length === 1 ? '1 job' : `${history.length} jobs`} for {job.name}
        </span>
        {history.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={item.id === job.id}
            onClick={() => jobs.show(item)}
            className={cn(
              'flex cursor-pointer flex-col gap-[3px] rounded-md border bg-white px-3 py-[9px] text-left hover:bg-[#f0f0f1]',
              item.id === job.id ? 'border-brand' : 'border-rule',
            )}
          >
            <span className="flex justify-between gap-2 text-[13px] font-semibold">
              {item.id}
              <span className="flex items-center gap-[7px] font-medium">
                <StateDot color={JOB_LOOK[item.state].color} />
                {JOB_LOOK[item.state].label}
              </span>
            </span>
            <span className="text-xs text-ink-muted">
              Video {item.number}, {formatDay(item.startedAt, true)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
});

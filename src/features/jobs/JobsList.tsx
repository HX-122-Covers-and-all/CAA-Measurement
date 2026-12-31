import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { DateFilterMenu } from '@/components/DateFilterMenu';
import { FilterMenu } from '@/components/FilterMenu';
import { SearchField } from '@/components/SearchField';
import { pageButton } from '@/components/ui/pageStyles';
import { Spinner } from '@/components/ui/Spinner';
import { CATEGORIES } from '@/config/products';
import { useRunsRefresh } from '@/hooks/useRunsRefresh';
import { useStores } from '@/hooks/useStores';
import type { JobFilter } from '@/stores/JobsStore';
import { cn } from '@/utils/cn';
import { JOB_LOOK } from './jobLook';
import { JOB_GRID } from './jobGrid';
import { JobRow } from './JobRow';

const STATS: readonly { id: JobFilter; label: string }[] = [
  { id: 'all', label: 'All jobs' },
  { id: 'active', label: 'Active' },
  { id: 'queued', label: 'Queued' },
  { id: 'completed', label: 'Completed' },
  { id: 'failed', label: 'Failed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'stuck', label: 'Stuck over 4 h' },
];

const CATEGORY_OPTIONS = [
  { value: 'all' as const, label: 'All products' },
  ...CATEGORIES.map((c) => ({ value: c.id, label: c.plural })),
];

export const JobsList = observer(function JobsList() {
  const { jobs, projects } = useStores();
  useRunsRefresh();
  useEffect(() => {
    jobs.tick();
    const timer = setInterval(jobs.tick, 30_000);
    return () => clearInterval(timer);
  }, [jobs]);
  const visible = jobs.visible;

  return (
    <div className="flex h-dvh flex-col bg-white text-ink">
      <AppHeader />
      <main className="flex min-h-0 flex-1 flex-col px-4 pt-7 sm:px-10">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">Jobs</h1>

        <div role="group" aria-label="Filter jobs by status" className="mt-5 flex shrink-0 overflow-x-auto rounded-lg border border-rule">
          {STATS.map(({ id, label }, index) => {
            const isCurrent = jobs.filter === id;
            const count = jobs.count(id);
            const color = id === 'all' ? null : JOB_LOOK[id].color;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => jobs.setFilter(id)}
                className={cn(
                  'flex h-20 min-w-[130px] flex-1 cursor-pointer flex-col justify-center gap-1.5 px-4 text-left',
                  index > 0 && 'border-l border-rule-soft',
                  isCurrent ? 'bg-brand-soft shadow-[inset_0_-2px_0_var(--color-brand)]' : 'bg-white hover:bg-[#fafafa]',
                )}
              >
                <span className="flex items-center gap-[7px] text-[13px] font-medium whitespace-nowrap text-ink-muted">
                  {color && <span aria-hidden className="size-2 rounded-full" style={{ background: count ? color : '#d1d3d4' }} />}
                  {label}
                </span>
                <span
                  className={cn('text-[26px] leading-[1.1] font-bold', count === 0 && 'text-[#6d6e71]')}
                  style={count > 0 && color && (id === 'failed' || id === 'stuck') ? { color } : undefined}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <SearchField label="Search jobs" placeholder="Search by job number or customer" value={jobs.search} onChange={jobs.setSearch} />
          <FilterMenu name="Product category" value={jobs.category} options={CATEGORY_OPTIONS} onChange={jobs.setCategory} className="w-[168px]" />
          <DateFilterMenu name="Date started" todayLabel="Started today" value={jobs.started} onChange={jobs.setStarted} className="w-[176px]" />
        </div>

        {projects.error && projects.runs.length > 0 && (
          <p role="alert" className="mt-3 text-[13px] text-[#b42318]">
            Not up to date. {projects.error}
          </p>
        )}

        <div className="mt-3.5 min-h-0 flex-1 overflow-auto">
          {!projects.hasLoaded ? (
            <div className="flex justify-center py-16">
              <Spinner label="Loading jobs" className="text-ink-muted" />
            </div>
          ) : projects.error && projects.runs.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
              <p className="text-[15px] font-semibold">Couldn’t load jobs</p>
              <p className="max-w-md text-sm text-ink-muted">{projects.error}</p>
              <button type="button" onClick={() => projects.load()} className={pageButton('line')}>
                Try again
              </button>
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-14">
              <p className="text-[15px] font-semibold">
                {jobs.filter !== 'all' && jobs.count('all') > 0 ? `No ${JOB_LOOK[jobs.filter].label.toLowerCase()} jobs` : 'No jobs match'}
              </p>
              <button type="button" onClick={jobs.clearFilters} className={pageButton('line')}>
                Show all jobs
              </button>
            </div>
          ) : (
            <div className="min-w-[900px]">
              <div aria-hidden className={cn(JOB_GRID, 'sticky top-0 z-10 border-b border-rule-soft bg-white px-3 pb-2 text-xs font-semibold text-ink-muted')}>
                <span className="pl-7">Job</span>
                <span>Status</span>
                <span>Started</span>
                <span>Finished</span>
                <span>Time taken</span>
              </div>
              <ul>
                {visible.map((job) => (
                  <JobRow key={job.id} job={job} />
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
});

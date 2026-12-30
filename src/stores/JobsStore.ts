import { makeAutoObservable, observableRef } from 'mobx';
import type { ProductCategory } from '@/types/projectMeta';
import { ANY_DATE, matchesDate, type DateFilter } from '@/utils/dateFilter';
import { jobsFromRun, type Job, type JobState } from '@/utils/jobs';
import type { RootStore } from './RootStore';

export type JobFilter = 'all' | JobState;

/** The Admin's Jobs page, built from the same runs as the dashboard. */
export class JobsStore {
  filter: JobFilter = 'all';
  search = '';
  category: ProductCategory | 'all' = 'all';
  started: DateFilter = ANY_DATE;
  openId: string | null = null;
  /** Moves on while the page is open, so running times and "stuck" stay right. */
  now = Date.now();

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root'>(this, { root: false, started: observableRef }, { autoBind: true });
  }

  get all(): Job[] {
    const { projects, meta, auth } = this.root;
    if (!auth.canSeeJobs) return [];
    return projects.runs
      .flatMap((run) => jobsFromRun(run, meta.get(run.run_id), projects.details[run.run_id], this.now))
      .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  }

  private get filtered(): Job[] {
    const query = this.search.trim().toLowerCase();
    return this.all.filter(
      (job) =>
        (this.category === 'all' || job.category === this.category) &&
        matchesDate(job.startedAt, this.started) &&
        (!query || `${job.name} ${job.id}`.toLowerCase().includes(query)),
    );
  }

  get visible(): Job[] {
    return this.filtered.filter((job) => this.filter === 'all' || job.state === this.filter);
  }

  count(filter: JobFilter): number {
    return this.filtered.filter((job) => filter === 'all' || job.state === filter).length;
  }

  historyOf(runId: string): Job[] {
    return this.all.filter((job) => job.runId === runId).sort((a, b) => a.number - b.number);
  }

  setFilter(value: JobFilter) {
    this.filter = value;
  }

  setSearch(value: string) {
    this.search = value;
  }

  setCategory(value: ProductCategory | 'all') {
    this.category = value;
  }

  setStarted(value: DateFilter) {
    this.started = value;
  }

  toggle(job: Job) {
    if (this.openId === job.id) this.openId = null;
    else this.show(job);
  }

  /** Opens a job, leaving a status filter that would hide it. */
  show(job: Job) {
    this.openId = job.id;
    if (this.filter !== 'all' && this.filter !== job.state) this.filter = 'all';
    // The list has no failure reason or stage.
    if (job.state !== 'completed') void this.root.projects.loadDetail(job.runId);
  }

  clearFilters() {
    this.filter = 'all';
    this.search = '';
    this.category = 'all';
    this.started = ANY_DATE;
  }

  tick() {
    this.now = Date.now();
  }
}

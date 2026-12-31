import { makeAutoObservable, observableShallow, runInAction } from 'mobx';
import { errorMessage } from '@/services/http';
import type { RunsApi } from '@/services/runsApi';
import type { RunDetail, RunSummary } from '@/types/api';
import { EMPTY_META, type ProductCategory, type ProjectMeta } from '@/types/projectMeta';
import { metaFromRun } from '@/utils/projectMeta';

export type ProjectPeople = Partial<Pick<ProjectMeta, 'specialistId' | 'salesRepId'>>;

export class ProjectMetaStore {
  byRun: Record<string, ProjectMeta> = {};
  loadErrors: Record<string, string> = {};

  private readonly api: RunsApi;
  /** Stops an older response from overwriting a newer change. */
  private changes = 0;
  private changedAt: Record<string, number> = {};

  constructor(api: RunsApi) {
    this.api = api;
    makeAutoObservable<this, 'api' | 'changes' | 'changedAt'>(
      this,
      { api: false, byRun: observableShallow, changes: false, changedAt: false },
      { autoBind: true },
    );
  }

  get(runId: string | null): ProjectMeta {
    return (runId && this.byRun[runId]) || EMPTY_META;
  }

  has(runId: string): boolean {
    return runId in this.byRun;
  }

  /** Call before loading, then pass the result to `apply`. */
  startRead(): number {
    return this.changes;
  }

  apply(runs: readonly RunSummary[], readAt = this.changes) {
    const fresh = runs.filter((run) => (this.changedAt[run.run_id] ?? 0) <= readAt);
    this.byRun = { ...this.byRun, ...Object.fromEntries(fresh.map((run) => [run.run_id, metaFromRun(run)])) };
  }

  async load(runId: string): Promise<RunDetail | null> {
    const readAt = this.startRead();
    try {
      const run = await this.api.get(runId);
      this.apply([run], readAt);
      return run;
    } catch (error) {
      runInAction(() => {
        this.loadErrors = { ...this.loadErrors, [runId]: errorMessage(error, 'Could not open this project.') };
      });
      return null;
    }
  }

  setDetails(runId: string, category: ProductCategory, style: string) {
    return this.change(runId, this.api.updateDetails(runId, { category, style }));
  }

  assign(runId: string, { specialistId, salesRepId }: ProjectPeople, assignedBy: string | null) {
    return this.change(
      runId,
      this.api.assign(runId, { specialist_id: specialistId, sales_rep_id: salesRepId, assigned_by: assignedBy }),
    );
  }

  complete(runId: string, completedBy: string | null) {
    return this.change(runId, this.api.complete(runId, completedBy));
  }

  reopen(runId: string) {
    return this.change(runId, this.api.reopen(runId));
  }

  private async change(runId: string, request: Promise<RunSummary>) {
    const run = await request;
    this.changes += 1;
    this.changedAt[runId] = this.changes;
    this.apply([run]);
  }
}

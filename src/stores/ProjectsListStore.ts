import { makeAutoObservable, observableRef, runInAction } from 'mobx';
import { shapeFor, STYLE_NOT_SET } from '@/config/products';
import { errorMessage } from '@/services/http';
import type { RunDetail, RunStatus, RunSummary } from '@/types/api';
import type { ProductCategory, ProjectMeta } from '@/types/projectMeta';
import { ANY_DATE, matchesDate, type DateFilter } from '@/utils/dateFilter';
import { parseProjectFile } from '@/utils/projectFile';
import { isFromForm, projectState, type ProjectStatus } from '@/utils/projectStatus';
import type { RootStore } from './RootStore';

const API_PAGE_SIZE = 100;
const MAX_SCALE_CHECKS = 4;

export const LISTED_STATUSES: readonly RunStatus[] = ['created', 'queued', 'processing', 'converted', 'saved', 'failed'];

export type StatusTab = 'all' | Exclude<ProjectStatus, 'checking'> | 'unassigned';
/** A person's id, everyone, or nobody. */
export type PersonFilter = 'all' | 'none' | (string & {});

export interface ProjectRow {
  runId: string;
  name: string;
  meta: ProjectMeta;
  styleLabel: string;
  shape: string;
  status: ProjectStatus;
  statusLabel: string;
  isUploading: boolean;
  uploadError: string | null;
  failure: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Blocked work comes first, then the newest. */
const ORDER: Record<ProjectStatus, number> = {
  'needs-video': 0,
  failed: 0,
  'needs-scale': 1,
  processing: 2,
  checking: 3,
  ready: 3,
  completed: 4,
};

const isActive = (run: RunSummary) =>
  run.status === 'queued' || run.status === 'processing' || (run.status === 'created' && isFromForm(run));

const matchesPerson = (filter: PersonFilter, id: string | null) =>
  filter === 'all' || (filter === 'none' ? !id : id === filter);

/**
 * The dashboard. The API can only filter by status and name, so every run is loaded and joined here with what the
 * browser knows about it.
 */
export class ProjectsListStore {
  runs: RunSummary[] = [];
  /** Full details, fetched only for runs where something needs them (progress, the failure reason). */
  details: Record<string, RunDetail> = {};
  isLoading = false;
  hasLoaded = false;
  error: string | null = null;

  tab: StatusTab = 'all';
  search = '';
  category: ProductCategory | 'all' = 'all';
  specialist: PersonFilter = 'all';
  salesRep: PersonFilter = 'all';
  created: DateFilter = ANY_DATE;

  private requestId = 0;
  private isCheckingScales = false;

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root' | 'requestId' | 'isCheckingScales'>(
      this,
      {
        root: false,
        runs: observableRef,
        details: observableRef,
        created: observableRef,
        requestId: false,
        isCheckingScales: false,
      },
      { autoBind: true },
    );
  }

  /** Every project the signed-in person may see, before any filter. */
  get rows(): ProjectRow[] {
    const { meta, auth, uploads } = this.root;
    return this.runs
      .filter((run) => {
        // Runs made before the video was part of the form and never used: hidden, as they always were.
        if (run.status === 'created' && !isFromForm(run) && !meta.has(run.run_id)) return false;
        return auth.canSeeProject(meta.get(run.run_id));
      })
      .map((run) => {
        const runMeta = meta.get(run.run_id);
        const { status, label } = projectState(run, runMeta, uploads.progress(run.run_id), this.details[run.run_id]);
        return {
          runId: run.run_id,
          name: run.project_name,
          meta: runMeta,
          styleLabel: runMeta.style ?? STYLE_NOT_SET,
          shape: shapeFor(runMeta.category, runMeta.style),
          status,
          statusLabel: label,
          isUploading: uploads.isUploading(run.run_id),
          uploadError: uploads.error(run.run_id),
          failure: status === 'failed' ? (this.details[run.run_id]?.error ?? null) : null,
          createdAt: run.created_at,
          updatedAt: run.saved_at ?? run.converted_at ?? run.created_at,
        };
      });
  }

  private get filteredRows(): ProjectRow[] {
    const { role } = this.root.auth;
    return this.rows.filter(
      (row) =>
        (this.category === 'all' || row.meta.category === this.category) &&
        (role === 'specialist' || matchesPerson(this.specialist, row.meta.specialistId)) &&
        (role === 'sales' || matchesPerson(this.salesRep, row.meta.salesRepId)) &&
        matchesDate(row.createdAt, this.created),
    );
  }

  /** Tab counts follow the filters but not the search, as in the design. */
  count(tab: StatusTab): number {
    return this.filteredRows.filter((row) => this.isInTab(row, tab)).length;
  }

  get visibleRows(): ProjectRow[] {
    const query = this.search.trim().toLowerCase();
    return this.filteredRows
      .filter((row) => this.isInTab(row, this.tab))
      .filter((row) => !query || `${row.name} ${row.meta.style ?? ''}`.toLowerCase().includes(query))
      .sort((a, b) => ORDER[a.status] - ORDER[b.status] || Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  get hasActiveRuns(): boolean {
    return this.runs.some(isActive);
  }

  setTab(tab: StatusTab) {
    this.tab = tab;
  }

  setSearch(value: string) {
    this.search = value;
  }

  setCategory(value: ProductCategory | 'all') {
    this.category = value;
  }

  setSpecialist(value: PersonFilter) {
    this.specialist = value;
  }

  setSalesRep(value: PersonFilter) {
    this.salesRep = value;
  }

  setCreated(value: DateFilter) {
    this.created = value;
  }

  clearFilters() {
    this.tab = 'all';
    this.search = '';
    this.category = 'all';
    this.specialist = 'all';
    this.salesRep = 'all';
    this.created = ANY_DATE;
  }

  /** `silent` refreshes in the background: a failure keeps the rows already on screen. */
  async load(silent = false) {
    const requestId = ++this.requestId;
    if (!silent) {
      this.isLoading = true;
      this.error = null;
    }
    try {
      const lists = await Promise.all(LISTED_STATUSES.map((status) => this.loadStatus(status)));
      if (requestId !== this.requestId) return;
      // A run can change status between two of the requests and be listed twice; the later status wins.
      const byId = new Map(lists.flat().map((run) => [run.run_id, run]));
      runInAction(() => {
        this.runs = [...byId.values()];
        this.error = null;
      });
      void this.loadProgress();
      void this.checkScales();
    } catch (error) {
      if (requestId !== this.requestId) return;
      runInAction(() => {
        if (!silent || !this.hasLoaded) this.error = errorMessage(error, 'Could not load projects.');
      });
    } finally {
      if (requestId === this.requestId) {
        runInAction(() => {
          this.isLoading = false;
          this.hasLoaded = true;
        });
      }
    }
  }

  async loadDetail(runId: string) {
    try {
      const detail = await this.root.api.get(runId);
      runInAction(() => {
        this.details = { ...this.details, [runId]: detail };
      });
    } catch {
      /* Only adds detail to a row that is already shown; the next refresh tries again. */
    }
  }

  private isInTab(row: ProjectRow, tab: StatusTab): boolean {
    if (tab === 'all') return true;
    if (tab === 'unassigned') return !row.meta.specialistId || !row.meta.salesRepId;
    return row.status === tab;
  }

  private async loadStatus(status: RunStatus): Promise<RunSummary[]> {
    const items: RunSummary[] = [];
    for (;;) {
      const page = await this.root.api.list({ status, limit: API_PAGE_SIZE, offset: items.length });
      if (!Array.isArray(page?.items)) throw new Error('Unexpected response from the runs API.');
      items.push(...page.items);
      if (page.items.length === 0 || items.length >= page.total) return items;
    }
  }

  private async loadProgress() {
    const needed = this.runs.filter(
      (run) => isActive(run) || (isFromForm(run) && run.status === 'failed' && this.details[run.run_id]?.status !== 'failed'),
    );
    await Promise.all(needed.map((run) => this.loadDetail(run.run_id)));
  }

  /** Reads the saved file of each run whose scale is not known yet, a few at a time, and remembers the answer. */
  private async checkScales() {
    if (this.isCheckingScales) return;
    this.isCheckingScales = true;
    const { api, meta } = this.root;
    const waiting = this.rows
      .filter((row) => row.status === 'checking')
      .map((row) => row.runId);
    const worker = async () => {
      for (let runId = waiting.shift(); runId; runId = waiting.shift()) {
        try {
          const run = await api.get(runId);
          const saved = run.json_url ? parseProjectFile(await api.fetchProjectFile(run.json_url)) : null;
          const c = saved?.data.calibration;
          await meta.update(runId, { scale: { savedAt: run.saved_at, isSet: !!(c?.calA && c.calB && c.calLength) } });
        } catch {
          /* Stays "checking"; the next load tries again. */
        }
      }
    };
    try {
      await Promise.all(Array.from({ length: MAX_SCALE_CHECKS }, worker));
    } finally {
      this.isCheckingScales = false;
    }
  }
}

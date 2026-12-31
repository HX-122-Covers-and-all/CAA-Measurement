import { makeAutoObservable, observableShallow, runInAction } from 'mobx';
import { errorMessage } from '@/services/http';
import type { RunSummary } from '@/types/api';
import { pollDelay } from '@/utils/polling';
import type { RootStore } from './RootStore';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
const STATUS_FILTERS = ['all', 'saved', 'converted', 'failed'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

/** The Projects page: a searchable list of all projects, newest first. */
export class ProjectsListStore {
  items: RunSummary[] = [];
  total = 0;
  page = 0;
  search = '';
  status: StatusFilter = 'all';
  isLoading = false;
  hasLoaded = false;
  error: string | null = null;
  /** Why a project could not be deleted. */
  deleteError: string | null = null;

  private requestId = 0;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root' | 'requestId' | 'searchTimer'>(
      this,
      { root: false, items: observableShallow, requestId: false, searchTimer: false },
      { autoBind: true },
    );
  }

  get pageCount(): number {
    return Math.max(1, Math.ceil(this.total / PAGE_SIZE));
  }

  get canGoBack(): boolean {
    return this.page > 0 && !this.isLoading;
  }

  get canGoForward(): boolean {
    return this.page + 1 < this.pageCount && !this.isLoading;
  }

  /** How often the shown rows need a refresh, or null when none will change by itself. */
  get refreshDelay(): number | null {
    const delays = this.items.map((item) => pollDelay(item.status)).filter((delay) => delay !== null);
    return delays.length > 0 ? Math.min(...delays) : null;
  }

  /** While saves stay in the browser, the server never has a project with status "saved". */
  get statusFilters(): readonly StatusFilter[] {
    return this.root.api.savesInBrowser ? STATUS_FILTERS.filter((status) => status !== 'saved') : STATUS_FILTERS;
  }

  get isEmpty(): boolean {
    return this.hasLoaded && !this.isLoading && !this.error && this.items.length === 0;
  }

  setSearch(value: string) {
    this.search = value;
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(0), SEARCH_DEBOUNCE_MS);
  }

  setStatus(value: StatusFilter) {
    this.status = value;
    void this.load(0);
  }

  nextPage() {
    if (this.canGoForward) void this.load(this.page + 1);
  }

  previousPage() {
    if (this.canGoBack) void this.load(this.page - 1);
  }

  /** `silent` refreshes in the background without the loading state (no dimming of the table). */
  async load(page = this.page, silent = false) {
    const requestId = ++this.requestId;
    this.page = page;
    if (!silent) this.isLoading = true;
    if (!silent) this.error = null;

    try {
      const result = await this.root.api.list({
        status: this.status === 'all' ? undefined : this.status,
        project_name: this.search.trim() || undefined,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      });
      if (requestId !== this.requestId) return;
      if (!Array.isArray(result?.items)) throw new Error('Unexpected response from the server.');
      if (result.items.length === 0 && page > 0) {
        // The last project of this page is gone.
        await this.load(Math.max(0, Math.ceil(result.total / PAGE_SIZE) - 1), silent);
        return;
      }
      runInAction(() => {
        this.items = result.items;
        this.total = result.total;
      });
    } catch (error) {
      if (requestId !== this.requestId) return;
      runInAction(() => {
        if (!silent) this.error = errorMessage(error, 'Could not load projects.');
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

  async remove(run: RunSummary) {
    this.deleteError = null;
    try {
      await this.root.api.remove(run.run_id);
    } catch (error) {
      runInAction(() => {
        this.deleteError = `Could not delete "${run.project_name}": ${errorMessage(error, 'please try again.')}`;
      });
    }
    await this.load(undefined, true);
  }
}

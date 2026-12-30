import { makeAutoObservable, observableShallow, runInAction } from 'mobx';
import { PROJECT_META_KEY, type ProjectMetaApi } from '@/services/projectMetaApi';
import { EMPTY_META, type ProjectMeta } from '@/types/projectMeta';

/** Category, cover style, people and upload history of each project, by run id. */
export class ProjectMetaStore {
  byRun: Record<string, ProjectMeta> = {};
  hasLoaded = false;

  private readonly api: ProjectMetaApi;

  constructor(api: ProjectMetaApi) {
    this.api = api;
    makeAutoObservable<this, 'api'>(this, { api: false, byRun: observableShallow }, { autoBind: true });
    void this.load();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === PROJECT_META_KEY || event.key === null) void this.load();
      });
    }
  }

  get(runId: string | null): ProjectMeta {
    return (runId && this.byRun[runId]) || EMPTY_META;
  }

  has(runId: string): boolean {
    return runId in this.byRun;
  }

  async load() {
    const byRun = await this.api.list();
    runInAction(() => {
      this.byRun = byRun;
      this.hasLoaded = true;
    });
  }

  async update(runId: string, patch: Partial<ProjectMeta>) {
    const meta = await this.api.update(runId, patch);
    runInAction(() => {
      this.byRun = { ...this.byRun, [runId]: meta };
    });
  }

  recordUpload(runId: string) {
    return this.update(runId, { uploads: [...this.get(runId).uploads, new Date().toISOString()] });
  }
}

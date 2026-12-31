import { runInAction } from 'mobx';
import { describe, expect, it, vi } from 'vitest';
import type { RunsApi } from '@/services/runsApi';
import type { RunDetail, RunStatus, RunSummary } from '@/types/api';
import { EMPTY_META, type ProjectMeta } from '@/types/projectMeta';
import type { Role } from '@/types/auth';
import { jobsFromRun, stepStates } from '@/utils/jobs';
import { projectState } from '@/utils/projectStatus';
import { RootStore } from './RootStore';

const run = (id: string, status: RunStatus, created_at = '2026-12-01T10:00:00Z'): RunSummary => ({
  run_id: id,
  project_name: `Customer ${id}`,
  status,
  created_at,
  converted_at: null,
  saved_at: status === 'saved' ? '2026-12-02T10:00:00Z' : null,
});
const meta = (patch: Partial<ProjectMeta>): ProjectMeta => ({ ...EMPTY_META, ...patch });

function fakeApi(runs: RunSummary[], extra: Partial<RunsApi> = {}): RunsApi {
  return {
    list: vi.fn(async ({ status, limit = 50, offset = 0 } = {}) => {
      const found = runs.filter((r) => r.status === status);
      return { items: found.slice(offset, offset + limit), total: found.length };
    }),
    get: vi.fn(async (id: string) => ({ ...runs.find((r) => r.run_id === id), json_url: null }) as RunDetail),
    ...extra,
  } as unknown as RunsApi;
}

function setup(role: Role, runs: RunSummary[], metas: Record<string, ProjectMeta>, extra?: Partial<RunsApi>) {
  const root = new RootStore({ api: fakeApi(runs, extra) });
  runInAction(() => {
    root.auth.user = { id: `${role}-1`, name: role, email: '', role };
    root.projects.runs = runs;
    root.meta.byRun = metas;
  });
  return root;
}

describe('project status', () => {
  it('tells a saved project with a scale from one without, and admits when it does not know', () => {
    expect(projectState(run('a', 'saved'), meta({ isScaleSet: true })).status).toBe('ready');
    expect(projectState(run('a', 'saved'), meta({ isScaleSet: false })).status).toBe('needs-scale');
    expect(projectState(run('a', 'saved'), EMPTY_META).status).toBe('checking');
    expect(projectState(run('a', 'saved'), meta({ isScaleSet: true, completedAt: '2026-12-03T00:00:00Z' })).label).toBe('Completed');
  });

  it('covers the other states', () => {
    expect(projectState(run('a', 'converted'), EMPTY_META).status).toBe('needs-scale');
    expect(projectState(run('a', 'failed'), EMPTY_META).status).toBe('needs-video');
    expect(projectState(run('a', 'created'), EMPTY_META, 40)).toEqual({ status: 'processing', label: 'Uploading video, 40%' });
    expect(projectState(run('a', 'processing'), EMPTY_META, null, { progress: 62 } as RunDetail).label).toBe('Building 3D model, 62%');
  });
});

describe('the dashboard', () => {
  const runs = [run('old', 'saved', '2026-11-01T10:00:00Z'), run('new', 'saved', '2026-12-05T10:00:00Z'), run('bad', 'failed'), run('empty', 'created')];
  const metas = {
    old: meta({ isScaleSet: true, category: 'table', style: 'Round Table', specialistId: 'specialist-1', salesRepId: 'sales-1' }),
    new: meta({ isScaleSet: true, category: 'grill', style: 'Kettle Grill', salesRepId: 'sales-1' }),
  };

  it('puts blocked work first, then the newest, and hides unused empty runs', () => {
    const { projects } = setup('admin', runs, metas);
    expect(projects.visibleRows.map((r) => r.runId)).toEqual(['bad', 'new', 'old']);
    expect([projects.count('all'), projects.count('ready'), projects.count('unassigned')]).toEqual([3, 2, 2]);
  });

  it('shows people only what is assigned to them', () => {
    expect(setup('specialist', runs, metas).projects.rows.map((r) => r.runId)).toEqual(['old']);
    expect(setup('sales', runs, metas).projects.rows).toHaveLength(2);
  });

  it('shows projects from the form while they upload, and a failure as final with its reason', async () => {
    const form = (id: string, status: RunStatus) => ({ ...run(id, status), customer_name: 'Ann' });
    const formRuns = [form('up', 'created'), form('wait', 'queued'), form('bad', 'failed'), form('done', 'converted')];
    const get = vi.fn(async (id: string) => ({ ...formRuns.find((r) => r.run_id === id), progress: 40, error: 'Too dark' }) as RunDetail);
    const { projects, jobs } = setup('admin', formRuns, {}, { get });
    await projects.load();
    await vi.waitFor(() => expect(projects.rows.find((r) => r.runId === 'bad')?.failure).toBe('Too dark'));
    const labels = Object.fromEntries(projects.rows.map((r) => [r.runId, r.statusLabel]));
    expect(labels).toEqual({ up: 'Uploading video, 40%', wait: 'Waiting to start', bad: 'Failed', done: 'Needs calibration' });
    expect([projects.count('failed'), projects.count('needs-video')]).toEqual([1, 0]);
    expect(jobs.all.map((j) => j.runId).sort()).toEqual(['bad', 'done', 'wait']);
    await projects.load();
    expect(get.mock.calls.filter(([id]) => id === 'bad')).toHaveLength(1);
  });

  it('combines filters, and clears them', () => {
    const { projects } = setup('admin', runs, metas);
    projects.setSalesRep('sales-1');
    projects.setCategory('table');
    expect(projects.visibleRows.map((r) => r.runId)).toEqual(['old']);
    projects.setSpecialist('none');
    expect(projects.visibleRows).toHaveLength(0);
    projects.clearFilters();
    projects.setSearch('kettle');
    expect(projects.visibleRows.map((r) => r.runId)).toEqual(['new']);
  });

  it('loads every page of runs', async () => {
    const many = Array.from({ length: 230 }, (_, i) => run(`r${i}`, 'failed'));
    const root = setup('admin', many, {});
    await root.projects.load();
    expect(root.projects.runs).toHaveLength(230);
  });

  it('finds out whether runs saved earlier have a scale', async () => {
    const root = setup('admin', [run('x', 'saved')], {}, { get: async () => ({ ...run('x', 'saved'), scale_set: true }) as RunDetail });
    await root.projects.load();
    await vi.waitFor(() => expect(root.projects.rows[0].status).toBe('ready'));
  });

  it('shows what the backend says about people and completion', async () => {
    const saved = { ...run('x', 'saved'), scale_set: true, specialist_id: 'specialist-1', sales_rep_id: 'sales-1' };
    const root = setup('specialist', [{ ...saved, completed_at: '2026-12-03T00:00:00Z' }, { ...saved, run_id: 'y' }], {});
    await root.projects.load();
    expect(Object.fromEntries(root.projects.rows.map((r) => [r.runId, r.status]))).toEqual({ x: 'completed', y: 'ready' });
    expect([root.projects.count('completed'), root.projects.count('unassigned')]).toEqual([1, 0]);
  });

  it('is not undone by an answer from before a change', async () => {
    const before = run('x', 'converted');
    const root = setup('admin', [before], {}, { assign: async () => ({ ...before, specialist_id: 'specialist-1' }) });
    const readAt = root.meta.startRead();
    await root.meta.assign('x', { specialistId: 'specialist-1' }, 'admin-1');
    root.meta.apply([before], readAt);
    expect(root.meta.get('x').specialistId).toBe('specialist-1');
  });
});

it('says that the list is not up to date when refreshing keeps failing', async () => {
  const { projects } = setup('admin', [run('a', 'saved')], {}, {
    list: vi.fn().mockRejectedValue(new Error('The database is older')),
  });
  projects.hasLoaded = true;
  await projects.load(true);
  expect(projects.error).toBeNull();
  await projects.load(true);
  expect(projects.error).toMatch(/older/);
  expect(projects.rows).toHaveLength(1);
});

describe('uploads', () => {
  it('keeps the reason when an upload fails, and forgets it when the next one works', async () => {
    const uploadVideo = vi.fn().mockRejectedValueOnce(new Error('Connection lost')).mockResolvedValueOnce({ status: 'queued' });
    const root = setup('admin', [run('up', 'failed')], {}, { uploadVideo });
    await root.uploads.start('up', {} as File);
    expect(root.uploads.error('up')).toBe('Connection lost');
    expect(root.uploads.isUploading('up')).toBe(false);
    await root.uploads.start('up', {} as File);
    expect(root.uploads.error('up')).toBeNull();
  });
});

describe('jobs', () => {
  it('lists one job per uploaded video, the earlier ones as failed', () => {
    const uploads = ['2026-12-01T10:00:00Z', '2026-12-03T10:00:00Z'];
    const jobs = jobsFromRun({ ...run('j', 'converted'), converted_at: '2026-12-03T10:25:00Z' }, meta({ uploads }));
    expect(jobs.map((j) => [j.state, j.isReplaced])).toEqual([['failed', true], ['completed', false]]);
    expect(stepStates(jobs[1]).every((s) => s === 'done')).toBe(true);
  });

  it('knows the running step, and when a job is stuck', () => {
    const detail = { stage: 'aerotriangulation' } as RunDetail;
    const start = Date.parse('2026-12-01T10:00:00Z');
    const [job] = jobsFromRun(run('j', 'processing'), EMPTY_META, detail, start + 60_000);
    expect(job.state).toBe('active');
    expect(stepStates(job)).toEqual(['done', 'done', 'current', 'waiting', 'waiting']);
    expect(jobsFromRun(run('j', 'processing'), EMPTY_META, detail, start + 5 * 3_600_000)[0].state).toBe('stuck');
    expect(jobsFromRun(run('j', 'created'), EMPTY_META)).toEqual([]);
  });
});

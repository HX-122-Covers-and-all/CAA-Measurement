import { CanceledError } from 'axios';
import type { AccessUpdate, DetailsUpdate, Health, ListRunsParams, RunDetail, RunList, RunSummary, SaveResponse, VideoResponse } from '@/types/api';
import type { ProjectFile } from '@/types/projectFile';
import { readJson, writeText } from '../browserStorage';
import { ApiError } from '../http';
import { seedRuns, type MockRun } from './mockSeed';

/**
 * A stand-in for the backend, used by `npm run dev:mock` (see `runsApi`). The projects come from
 * mockProjects.json and their models and videos from /public/test-data. Only what is changed in the app (saves,
 * uploads, new projects) is kept, in localStorage, so an edit to the JSON shows after a reload.
 */

const STORAGE_KEY = 'itwin.mock.runs.v2';
/** Used for projects created in the app, whose video is not really processed. */
const MODEL_URL = '/mock/model.glb';
const VIDEO_URL = '/mock/video.mp4';
const JSON_URL_PREFIX = 'mock://metadata/';
const UPLOAD_MS = 1500;
const STAGES = ['extracting_frames', 'aerotriangulation', 'reconstruction', 'converting'] as const;
const PROCESSING_MS = 8000;

/** What was changed in the app, by run id. A project created there is kept whole. */
type Changes = Record<string, Partial<MockRun>>;

const readChanges = () => (readJson(STORAGE_KEY) ?? {}) as Changes;

let loadedRuns: MockRun[] | null = null;

function allRuns(): MockRun[] {
  if (loadedRuns) return loadedRuns;
  const changes = readChanges();
  const seeded = seedRuns().map((run) => ({ ...run, ...changes[run.run_id] }));
  const isSeeded = new Set(seeded.map((run) => run.run_id));
  // A change to a project that has since left the JSON is not a whole run, and is skipped.
  const created = Object.values(changes).filter((run): run is MockRun => !!run.run_id && !isSeeded.has(run.run_id));
  loadedRuns = [...created, ...seeded];
  return loadedRuns;
}

function change(run: MockRun, patch: Partial<MockRun>) {
  Object.assign(run, patch);
  const changes = readChanges();
  writeText(STORAGE_KEY, JSON.stringify({ ...changes, [run.run_id]: { ...changes[run.run_id], ...patch } }));
}

/** Goes back to mockProjects.json (call `resetMockData()` from the browser console). */
function resetMockData() {
  writeText(STORAGE_KEY, null);
  window.location.reload();
}
if (import.meta.env.MODE === 'mock') Object.assign(globalThis, { resetMockData });

const delay = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new CanceledError());
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new CanceledError());
      },
      { once: true },
    );
  });

const find = (runId: string): MockRun => {
  const run = allRuns().find((r) => r.run_id === runId);
  if (!run) throw new ApiError(404, 'Run not found.');
  return run;
};

/** Moves a run uploaded in the app forward by the time that has passed. The JSON's own jobs stay where they are. */
function advance(run: MockRun) {
  if (run.processing_started_at === null || (run.status !== 'queued' && run.status !== 'processing')) return;
  const elapsed = Date.now() - run.processing_started_at;
  if (elapsed >= PROCESSING_MS) {
    change(run, { status: 'converted', converted_at: new Date().toISOString() });
  } else if (elapsed > 500) {
    run.status = 'processing';
  }
}

const dimensions = (file: ProjectFile | null) =>
  JSON.stringify([file?.measurementData.calibration, file?.measurementData.measurements]);

const hasScale = (file: ProjectFile) => {
  const { calA, calB, calLength } = file.measurementData.calibration;
  return !!(calA && calB && calLength);
};

function toDetail(run: MockRun): RunDetail {
  advance(run);
  const isUploaded = run.processing_started_at !== null && (run.status === 'queued' || run.status === 'processing');
  const fraction = Math.min((Date.now() - (run.processing_started_at ?? 0)) / PROCESSING_MS, 0.99);
  const hasModel = run.status === 'converted' || run.status === 'saved';
  return {
    run_id: run.run_id,
    project_name: run.project_name,
    status: run.status,
    created_at: run.created_at,
    converted_at: run.converted_at,
    saved_at: run.saved_at,
    category: run.category,
    style: run.style,
    specialist_id: run.specialist_id,
    sales_rep_id: run.sales_rep_id,
    scale_set: run.metadata ? hasScale(run.metadata) : null,
    completed_at: run.completed_at,
    uploads: run.uploads,
    error: run.status === 'failed' ? (run.error ?? 'The video could not be turned into a 3D model.') : null,
    error_code: run.status === 'failed' ? 'mock_failure' : null,
    stage: isUploaded ? STAGES[Math.min(Math.floor(fraction * STAGES.length), STAGES.length - 1)] : run.stage,
    progress: isUploaded ? Math.round(fraction * 100) : run.progress,
    photo_count: hasModel ? 120 : null,
    glb_url: hasModel ? (run.scan ? `/test-data/${run.scan}/model.glb` : MODEL_URL) : null,
    json_url: run.metadata ? JSON_URL_PREFIX + run.run_id : null,
    video_status: run.has_video ? 'stored' : null,
    video_url: run.has_video ? (run.scan ? `/test-data/${run.scan}/video.mp4` : VIDEO_URL) : null,
    expires_in: 3600,
  };
}

export const mockBackend = {
  async health(): Promise<Health> {
    await delay(100);
    return { status: 'ok', capture: { available: true, code: null, message: null, engine_version: 'mock', state: 'idle' } };
  },

  async create(projectName: string) {
    await delay(200);
    const run: MockRun = {
      run_id: `mock-run-${Math.random().toString(36).slice(2, 10)}`,
      project_name: projectName,
      status: 'created',
      created_at: new Date().toISOString(),
      converted_at: null,
      saved_at: null,
      processing_started_at: null,
      has_video: false,
      metadata: null,
      scan: null,
      stage: null,
      progress: null,
      error: null,
      category: null,
      style: null,
      specialist_id: null,
      sales_rep_id: null,
      completed_at: null,
      uploads: [],
    };
    loadedRuns = [run, ...allRuns()];
    change(run, run);
    return toDetail(run);
  },

  /** Pretends to upload: counts progress up, then queues the run. The file itself is discarded. */
  async uploadVideo(
    runId: string,
    _video: File,
    options: { onUploadProgress: (percent: number) => void; signal?: AbortSignal },
  ): Promise<VideoResponse> {
    const run = find(runId);
    const steps = 10;
    for (let i = 1; i <= steps; i += 1) {
      await delay(UPLOAD_MS / steps, options.signal);
      options.onUploadProgress(Math.round((i / steps) * 100));
    }
    change(run, {
      status: 'queued',
      processing_started_at: Date.now(),
      has_video: true,
      stage: null,
      progress: null,
      error: null,
      uploads: [...(run.uploads ?? []), new Date().toISOString()],
    });
    return { run_id: runId, status: 'queued', duration_seconds: 42 };
  },

  async save(runId: string, projectFile: ProjectFile): Promise<SaveResponse> {
    await delay(150);
    const run = find(runId);
    const saved_at = new Date().toISOString();
    const isSame = dimensions(run.metadata) === dimensions(projectFile);
    change(run, { metadata: projectFile, status: 'saved', saved_at, completed_at: isSame ? run.completed_at : null });
    return { run_id: runId, status: 'saved', saved_at };
  },

  async updateDetails(runId: string, details: DetailsUpdate): Promise<RunSummary> {
    const run = find(runId);
    change(run, details);
    return toDetail(run);
  },

  async assign(runId: string, { specialist_id, sales_rep_id }: AccessUpdate): Promise<RunSummary> {
    const run = find(runId);
    change(run, {
      ...(specialist_id === undefined ? {} : { specialist_id }),
      ...(sales_rep_id === undefined ? {} : { sales_rep_id }),
    });
    return toDetail(run);
  },

  async complete(runId: string, _completedBy: string | null): Promise<RunSummary> {
    const run = find(runId);
    if (!run.metadata || !hasScale(run.metadata) || run.metadata.measurementData.measurements.length === 0) {
      throw new ApiError(409, 'Add at least one measurement before marking the project as complete');
    }
    change(run, { completed_at: new Date().toISOString() });
    return toDetail(run);
  },

  async reopen(runId: string): Promise<RunSummary> {
    const run = find(runId);
    change(run, { completed_at: null });
    return toDetail(run);
  },

  async list(params: ListRunsParams = {}, signal?: AbortSignal): Promise<RunList> {
    await delay(150, signal);
    const search = params.project_name?.trim().toLowerCase();
    const matches = allRuns()
      .map(toDetail)
      .filter((run) => (!params.status || run.status === params.status) && (!search || run.project_name.toLowerCase().includes(search)))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const offset = params.offset ?? 0;
    const items = matches.slice(offset, offset + (params.limit ?? 50));
    return { items, total: matches.length };
  },

  async get(runId: string, signal?: AbortSignal): Promise<RunDetail> {
    await delay(150, signal);
    return toDetail(find(runId));
  },

  async fetchProjectFile(url: string): Promise<unknown> {
    await delay(100);
    const run = find(url.replace(JSON_URL_PREFIX, ''));
    if (!run.metadata) throw new ApiError(404, 'No saved metadata for this run.');
    return run.metadata;
  },
};

import { CanceledError } from 'axios';
import {
  isProcessingStatus,
  type CreatedRun,
  type ListRunsParams,
  type RunDetail,
  type RunList,
  type RunStatus,
  type SaveResponse,
  type VideoAttempt,
} from '@/types/api';
import type { ProjectFile } from '@/types/projectFile';
import { ApiError } from '../http';
import type { UploadOptions } from '../multipartUpload';
import type { RunsApi } from '../runsApi';

/**
 * A stand-in for the backend, used by `npm run dev:mock` (see `runsApi`). Runs and saved metadata live in
 * localStorage so they survive a reload. The model and video are static files in /public/mock.
 */

const STORAGE_KEY = 'itwin.mock.runs.v2';
const MODEL_URL = `${import.meta.env.BASE_URL}mock/model.glb`;
const VIDEO_URL = `${import.meta.env.BASE_URL}mock/video.mp4`;
const UPLOAD_MS = 1500;
const STAGES = ['uploaded', 'extracting', 'queued', 'processing'] as const;
const PROCESSING_MS = 8000;

interface MockRun {
  run_id: string;
  project_name: string;
  status: RunStatus;
  created_at: string;
  saved_at: string | null;
  processing_started_at: number | null;
  attempt: VideoAttempt | null;
  metadata: ProjectFile | null;
}

const SAMPLE_VIDEO: VideoAttempt = { attempt_id: 'mock-attempt', filename: 'video.mp4', size_bytes: 1024 };

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const SAMPLE_METADATA: ProjectFile = {
  projectName: 'Sample - saved project',
  savedAt: ago(20),
  displayUnit: 'mm',
  measurementData: {
    version: 2,
    nextColorIndex: 2,
    calibration: {
      calA: [0, -14.9, 0],
      calB: [0, 12, 0],
      calLength: 27,
      calUnit: 'mm',
      calMode: 'y',
    },
    measurements: [
      {
        id: 'mock-m1',
        name: 'Width',
        colorIndex: 0,
        visible: true,
        a: [-10.8, 0, 0],
        b: [10.8, 0, 0],
        selectedAxis: 'x',
        createdAt: Date.now() - 20 * 3_600_000,
      },
      {
        id: 'mock-m2',
        name: 'Diagonal',
        colorIndex: 1,
        visible: true,
        a: [-10.8, -14.9, 0],
        b: [10.8, 12, 0],
        selectedAxis: 'euclidean',
        createdAt: Date.now() - 19 * 3_600_000,
      },
    ],
  },
};

function seed(): MockRun[] {
  return [
    {
      run_id: 'mock-run-saved',
      project_name: 'Sample - saved project',
      status: 'saved',
      created_at: ago(48),
      saved_at: ago(20),
      processing_started_at: null,
      attempt: SAMPLE_VIDEO,
      metadata: SAMPLE_METADATA,
    },
    {
      run_id: 'mock-run-converted',
      project_name: 'Sample - model ready, not measured',
      status: 'converted',
      created_at: ago(5),
      saved_at: null,
      processing_started_at: null,
      attempt: SAMPLE_VIDEO,
      metadata: null,
    },
    {
      run_id: 'mock-run-empty',
      project_name: 'Sample - empty (upload a video)',
      status: 'created',
      created_at: ago(1),
      saved_at: null,
      processing_started_at: null,
      attempt: null,
      metadata: null,
    },
    {
      run_id: 'mock-run-failed',
      project_name: 'Sample - failed run',
      status: 'failed',
      created_at: ago(30),
      saved_at: null,
      processing_started_at: null,
      attempt: SAMPLE_VIDEO,
      metadata: null,
    },
  ];
}

function load(): MockRun[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as MockRun[];
  } catch {
    /* fall through to the seed data */
  }
  const runs = seed();
  persist(runs);
  return runs;
}

function persist(runs: MockRun[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(runs));
  } catch {
    /* storage full or blocked: the mock keeps working for this page load only */
  }
}

let runs: MockRun[] = load();

/** Wipes the mock data back to the seed runs (call `resetMockData()` from the browser console). */
export function resetMockData() {
  runs = seed();
  persist(runs);
}
(globalThis as { resetMockData?: () => void }).resetMockData = resetMockData;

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
  const run = runs.find((r) => r.run_id === runId);
  if (!run) throw new ApiError(404, 'Run not found.');
  return run;
};

const hasModel = (run: MockRun) => run.status === 'converted' || run.status === 'saved';

/** Moves a processing run forward by the time that has passed. */
function advance(run: MockRun) {
  if (!isProcessingStatus(run.status)) return;
  const elapsed = Date.now() - (run.processing_started_at ?? Date.now());
  const stage = STAGES[Math.floor((elapsed / PROCESSING_MS) * STAGES.length)];
  run.status = stage ?? 'converted';
  if (!stage) persist(runs);
}

function toDetail(run: MockRun): RunDetail {
  advance(run);
  const isStored = run.attempt !== null && run.status !== 'uploading';
  return {
    run_id: run.run_id,
    project_name: run.project_name,
    status: run.status,
    created_at: run.created_at,
    saved_at: run.saved_at,
    attempt: run.attempt,
    glb_url: hasModel(run) ? MODEL_URL : null,
    json_url: null,
    video_status: isStored ? 'stored' : null,
    video_url: isStored ? VIDEO_URL : null,
  };
}

const randomId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

function beginUpload(run: MockRun, video: File): string {
  const attempt_id = randomId('mock-attempt');
  run.attempt = { attempt_id, filename: video.name, size_bytes: video.size };
  run.status = 'uploading';
  run.metadata = null;
  run.saved_at = null;
  persist(runs);
  return attempt_id;
}

export const mockBackend: RunsApi = {
  savesInBrowser: false,

  async create(projectName: string, video: File): Promise<CreatedRun> {
    await delay(200);
    const run: MockRun = {
      run_id: randomId('mock-run'),
      project_name: projectName,
      status: 'created',
      created_at: new Date().toISOString(),
      saved_at: null,
      processing_started_at: null,
      attempt: null,
      metadata: null,
    };
    runs = [run, ...runs];
    return { run_id: run.run_id, upload: { attempt_id: beginUpload(run, video), links: [] } };
  },

  async remove(runId: string): Promise<void> {
    await delay(150);
    const run = find(runId);
    if (run.status === 'uploading' || isProcessingStatus(run.status)) {
      throw new ApiError(409, 'Another video of this project is being processed.', 'ATTEMPT_ACTIVE');
    }
    runs = runs.filter((item) => item !== run);
    persist(runs);
  },

  async startUpload(runId: string, video: File): Promise<string> {
    await delay(100);
    return beginUpload(find(runId), video);
  },

  /** Pretends to upload: counts progress up, then starts the processing. The file itself is discarded. */
  async uploadVideo(runId: string, _attemptId: string, _video: File, options: UploadOptions): Promise<void> {
    const run = find(runId);
    const steps = 10;
    for (let i = 1; i <= steps; i += 1) {
      await delay(UPLOAD_MS / steps, options.signal);
      options.onProgress(Math.round((i / steps) * 100));
    }
    run.status = 'uploaded';
    run.processing_started_at = Date.now();
    persist(runs);
  },

  async cancelVideo(runId: string): Promise<void> {
    await delay(100);
    const run = find(runId);
    run.status = 'created';
    run.attempt = null;
    persist(runs);
  },

  async save(runId: string, projectFile: ProjectFile): Promise<SaveResponse> {
    await delay(150);
    const run = find(runId);
    run.metadata = projectFile;
    run.status = 'saved';
    run.saved_at = new Date().toISOString();
    persist(runs);
    return { status: run.status, saved_at: run.saved_at };
  },

  async list(params: ListRunsParams = {}, signal?: AbortSignal): Promise<RunList> {
    await delay(150, signal);
    const search = params.project_name?.trim().toLowerCase();
    const matches = runs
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

  async fetchProjectFile(run: RunDetail): Promise<unknown> {
    await delay(100);
    return find(run.run_id).metadata;
  },
};

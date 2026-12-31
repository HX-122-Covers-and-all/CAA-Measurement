import type { CreatedRun, ListRunsParams, RunDetail, RunList, SaveResponse } from '@/types/api';
import type { ProjectFile } from '@/types/projectFile';
import { lastSavedAt, readSave, writeSave } from './browserSaves';
import { mockBackend } from './mock/mockBackend';
import { uploadInParts, type UploadOptions } from './multipartUpload';
import * as projects from './projectsApi';

/** What the stores need from a backend: the real one, the mock one, or static test data. */
export interface RunsApi {
  /** True when saves stay in this browser, so nobody else sees them. */
  readonly savesInBrowser: boolean;
  list(params?: ListRunsParams, signal?: AbortSignal): Promise<RunList>;
  get(runId: string, signal?: AbortSignal): Promise<RunDetail>;
  /** Creates a project and starts the upload of its video. The same key never creates a second project. */
  create(projectName: string, video: File, idempotencyKey: string): Promise<CreatedRun>;
  remove(runId: string): Promise<void>;
  /** Starts another video in an existing project and returns its attempt id. */
  startUpload(runId: string, video: File): Promise<string>;
  /** Sends the video, or the rest of it, and starts the processing. */
  uploadVideo(runId: string, attemptId: string, video: File, options: UploadOptions): Promise<void>;
  /** Stops an upload, or the processing of a video. */
  cancelVideo(runId: string, attemptId: string): Promise<void>;
  save(runId: string, projectFile: ProjectFile, modelUrl: string): Promise<SaveResponse>;
  /** The saved calibration and measurements of the run's current model, or null. */
  fetchProjectFile(run: RunDetail): Promise<unknown>;
}

const liveApi: RunsApi = {
  savesInBrowser: true,

  async list(params = {}, signal) {
    const { items, total } = await projects.listProjects({ ...params }, signal);
    return { items: items.map(toSummary), total };
  },

  async get(runId, signal) {
    const project = await projects.getProject(runId, signal);
    const glbUrl = project.model?.url ?? null;
    const save = glbUrl && readSave(runId, glbUrl);
    const summary = toSummary(project);
    return {
      ...summary,
      status: save && project.status === 'converted' ? 'saved' : project.status,
      saved_at: save ? save.savedAt : project.saved_at,
      attempt: project.attempt,
      glb_url: glbUrl,
      json_url: null,
      // The backend has no link to the original video yet.
      video_status: null,
      video_url: null,
    };
  },

  async create(projectName, video, idempotencyKey) {
    const { project_id, upload } = await projects.createProject(projectName, video, idempotencyKey);
    return { run_id: project_id, upload: upload && { attempt_id: upload.attempt_id, links: upload.parts } };
  },

  remove: projects.deleteProject,

  async startUpload(runId, video) {
    return (await projects.startUpload(runId, video)).attempt_id;
  },

  uploadVideo: uploadInParts,

  async cancelVideo(runId, attemptId) {
    await projects.cancelAttempt(runId, attemptId);
  },

  async save(runId, projectFile, modelUrl) {
    writeSave(runId, modelUrl, projectFile);
    return { status: 'saved', saved_at: projectFile.savedAt };
  },

  async fetchProjectFile(run) {
    return run.glb_url && readSave(run.run_id, run.glb_url);
  },
};

function toSummary(project: projects.Project) {
  return {
    run_id: project.project_id,
    project_name: project.project_name,
    status: project.status,
    created_at: project.created_at,
    saved_at: project.saved_at ?? lastSavedAt(project.project_id),
  };
}

/**
 * `npm run dev:mock` (Vite mode "mock") serves everything from static data in /public/mock, so the app
 * works without the backend. Every other mode talks to the real API.
 */
export const USE_MOCK_API = import.meta.env.MODE === 'mock';

export const runsApi: RunsApi = USE_MOCK_API ? mockBackend : liveApi;

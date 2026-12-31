import type { PartLink, RunStatus } from '@/types/api';
import { del, get, post } from './http';

/** The user API of itwin-backend, exactly as the server answers. The app uses it through `runsApi`. */

type AttemptStatus =
  | 'uploading'
  | 'uploaded'
  | 'extracting'
  | 'validating'
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface Project {
  project_id: string;
  project_name: string;
  status: RunStatus;
  created_at: string;
  updated_at: string;
  saved_at: string | null;
}

export interface ProjectDetail extends Project {
  attempt: {
    attempt_id: string;
    attempt_no: number;
    status: AttemptStatus;
    filename: string | null;
    size_bytes: number | null;
  } | null;
  model: { url: string; expires_in: number } | null;
}

interface CreatedProject extends Project {
  upload: { attempt_id: string; parts: PartLink[] } | null;
}

interface UploadState {
  status: AttemptStatus;
  part_size: number;
  part_count: number;
  /** Parts that S3 already has. */
  uploaded_parts: number[];
}

const videoOf = (file: File) => ({ filename: file.name, size_bytes: file.size });
const projectPath = (projectId: string) => `/projects/${encodeURIComponent(projectId)}`;
const attemptPath = (projectId: string, attemptId: string) => `${projectPath(projectId)}/attempts/${attemptId}`;

export const listProjects = (params: Record<string, string | number | undefined>, signal?: AbortSignal) =>
  get<{ items: Project[]; total: number }>('/projects', { params, signal });

export const getProject = (projectId: string, signal?: AbortSignal) =>
  get<ProjectDetail>(projectPath(projectId), { signal });

/** Creates the project and starts its upload. The same key never creates a second project. */
export const createProject = (name: string, video: File, idempotencyKey: string) =>
  post<CreatedProject>(
    '/projects',
    { project_name: name, video: videoOf(video) },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );

/** The server refuses (409) while a video is uploading or being processed. */
export const deleteProject = (projectId: string) => del(projectPath(projectId));

/** Starts a new video in an existing project. The server cancels an upload that was not finished. */
export const startUpload = (projectId: string, video: File) =>
  post<{ attempt_id: string }>(`${projectPath(projectId)}/attempts`, videoOf(video), {
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });

export const cancelAttempt = (projectId: string, attemptId: string) =>
  post<unknown>(`${attemptPath(projectId, attemptId)}/cancel`);

export const getUpload = (projectId: string, attemptId: string, signal?: AbortSignal) =>
  get<UploadState>(`${attemptPath(projectId, attemptId)}/upload`, { signal });

export const getPartLinks = (projectId: string, attemptId: string, partNumbers: number[], signal?: AbortSignal) =>
  post<{ parts: PartLink[] }>(
    `${attemptPath(projectId, attemptId)}/upload/parts`,
    { part_numbers: partNumbers },
    { signal },
  );

export const completeUpload = (projectId: string, attemptId: string, signal?: AbortSignal) =>
  post<unknown>(`${attemptPath(projectId, attemptId)}/upload/complete`, undefined, { signal });

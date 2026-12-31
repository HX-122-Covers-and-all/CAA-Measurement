export type RunStatus =
  | 'created'
  | 'uploading'
  | 'uploaded'
  | 'extracting'
  | 'validating'
  | 'queued'
  | 'processing'
  | 'converted'
  | 'saved'
  | 'failed';

/** The server is working on the video. `uploading` is not included: that depends on a browser. */
const PROCESSING: ReadonlySet<RunStatus> = new Set(['uploaded', 'extracting', 'validating', 'queued', 'processing']);

export function isProcessingStatus(status: RunStatus | null): boolean {
  return status !== null && PROCESSING.has(status);
}

/** State of the original video's copy in storage; null when it cannot be played. */
export type VideoStatus = 'uploading' | 'stored' | 'failed';

/** A project. The backend calls it `project`, the app and its test data call it `run`. */
export interface RunSummary {
  run_id: string;
  project_name: string;
  status: RunStatus;
  created_at: string;
  saved_at: string | null;
}

/** One uploaded video of a project. */
export interface VideoAttempt {
  attempt_id: string;
  filename: string | null;
  size_bytes: number | null;
}

export interface RunDetail extends RunSummary {
  /** The newest video. */
  attempt: VideoAttempt | null;
  /** The newest finished model. It stays available while a newer video is processed, or after that failed. */
  glb_url: string | null;
  json_url: string | null;
  video_status: VideoStatus | null;
  /** Link to the original video; set only when `video_status` is 'stored', expires like `glb_url`. */
  video_url: string | null;
}

/** A link to send one part of a video to. */
export interface PartLink {
  part_number: number;
  url: string;
}

export interface CreatedRun {
  run_id: string;
  /** Null when a repeated request finds an upload that has already ended. */
  upload: { attempt_id: string; links: PartLink[] } | null;
}

export interface SaveResponse {
  status: RunStatus;
  saved_at: string;
}

export interface RunList {
  items: RunSummary[];
  total: number;
}

export interface ListRunsParams {
  /** Every status when left out. */
  status?: RunStatus;
  project_name?: string;
  limit?: number;
  offset?: number;
}

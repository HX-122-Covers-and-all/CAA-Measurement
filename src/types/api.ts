export type RunStatus = 'created' | 'queued' | 'processing' | 'converted' | 'saved' | 'failed';

/** State of the original video's copy in storage; null for runs made before it was kept. */
export type VideoStatus = 'uploading' | 'stored' | 'failed';

export interface RunSummary {
  run_id: string;
  project_name: string;
  customer_name?: string | null;
  status: RunStatus;
  created_at: string;
  converted_at: string | null;
  saved_at: string | null;
  queued_at?: string | null;
  category?: string | null;
  style?: string | null;
  specialist_id?: string | null;
  sales_rep_id?: string | null;
  scale_set?: boolean | null;
  completed_at?: string | null;
  /** Only in the mock backend. */
  uploads?: string[];
}

export interface DetailsUpdate {
  category: string | null;
  style: string | null;
}

/** Null removes the person. */
export interface AccessUpdate {
  specialist_id?: string | null;
  sales_rep_id?: string | null;
  assigned_by: string | null;
}

export interface RunDetail extends RunSummary {
  error: string | null;
  error_code: string | null;
  stage: string | null;
  progress: number | null;
  photo_count: number | null;
  glb_url: string | null;
  json_url: string | null;
  video_status: VideoStatus | null;
  /** Link to the original video; set only when `video_status` is 'stored', expires like `glb_url`. */
  video_url: string | null;
  expires_in: number;
}

export interface VideoResponse {
  run_id: string;
  status: RunStatus;
  duration_seconds: number;
}

export interface SaveResponse {
  run_id: string;
  status: RunStatus;
  saved_at: string;
}

export interface RunList {
  items: RunSummary[];
  total: number;
}

export interface ListRunsParams {
  status?: RunStatus;
  project_name?: string;
  limit?: number;
  offset?: number;
}

export interface Health {
  status: string;
  capture: {
    available: boolean;
    code: string | null;
    message: string | null;
    engine_version: string | null;
    state: string | null;
  };
}

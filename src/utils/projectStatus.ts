import type { RunDetail, RunSummary } from '@/types/api';
import type { ProjectMeta } from '@/types/projectMeta';

export type ProjectStatus =
  | 'needs-video'
  | 'needs-scale'
  | 'processing'
  | 'checking'
  | 'ready'
  | 'failed'
  /** Not reachable yet: projects cannot be marked as complete. */
  | 'completed';

export interface ProjectState {
  status: ProjectStatus;
  label: string;
}

export function isFromForm(run: RunSummary): boolean {
  return !!run.customer_name;
}

/** Whether the run's latest save has a scale; null while that is not known. */
export function hasScale(run: RunSummary, meta: ProjectMeta): boolean | null {
  if (run.status !== 'saved') return false;
  if (!meta.scale) return null;
  // The API may write the same moment in more than one way.
  const isLatest = Date.parse(meta.scale.savedAt ?? '') === Date.parse(run.saved_at ?? '');
  return isLatest ? meta.scale.isSet : null;
}

/** What the dashboard says about a run. `uploadPercent` is set while its video uploads from this tab. */
export function projectState(
  run: RunSummary,
  meta: ProjectMeta,
  uploadPercent: number | null = null,
  detail?: RunDetail,
): ProjectState {
  if (uploadPercent !== null) return { status: 'processing', label: `Uploading video, ${uploadPercent}%` };
  if (isFromForm(run)) {
    if (run.status === 'failed') return { status: 'failed', label: 'Failed' };
    if (run.status === 'created') {
      return { status: 'processing', label: `Uploading video, ${Math.round(detail?.progress ?? 0)}%` };
    }
  }
  switch (run.status) {
    case 'created':
    case 'failed':
      return { status: 'needs-video', label: 'New video needed' };
    case 'queued':
      return { status: 'processing', label: 'Waiting to start' };
    case 'processing': {
      const percent = detail?.progress;
      return { status: 'processing', label: percent ? `Building 3D model, ${Math.round(percent)}%` : 'Building 3D model' };
    }
    default: {
      const scaled = hasScale(run, meta);
      if (scaled === null) return { status: 'checking', label: 'Checking calibration…' };
      return scaled
        ? { status: 'ready', label: 'Ready to measure' }
        : { status: 'needs-scale', label: 'Needs calibration' };
    }
  }
}

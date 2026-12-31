import { STYLE_NOT_SET } from '@/config/products';
import type { RunDetail, RunSummary } from '@/types/api';
import { isFromForm } from './projectStatus';
import type { ProductCategory, ProjectMeta } from '@/types/projectMeta';

export type JobState = 'active' | 'queued' | 'completed' | 'failed' | 'cancelled' | 'stuck';

/** One attempt to turn a video into a 3D model. */
export interface Job {
  id: string;
  runId: string;
  name: string;
  category: ProductCategory | null;
  styleLabel: string;
  state: JobState;
  startedAt: string;
  /** Null while running, and for failed jobs, whose end the API does not report. */
  finishedAt: string | null;
  /** Index into JOB_STEPS of the step it is on or stopped at; null when not known. */
  step: number | null;
  /** This is the project's `number`th video of `total`. */
  number: number;
  total: number;
  /** A newer video replaced this one. */
  isReplaced: boolean;
  isFromForm: boolean;
}

/** The steps the API reports, in order, with the stage names it uses for each. */
export const JOB_STEPS: readonly { name: string; stages: readonly string[] }[] = [
  { name: 'Extract frames', stages: ['extracting_frames'] },
  { name: 'Check frames', stages: ['preparing'] },
  { name: 'Align cameras', stages: ['aerotriangulation'] },
  { name: 'Build 3D model', stages: ['reconstruction'] },
  { name: 'Prepare model files', stages: ['converting'] },
];

const STUCK_AFTER_MS = 4 * 60 * 60 * 1000;

export function jobId(runId: string): string {
  return `JOB-${runId.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase()}`;
}

function stepOf(detail: RunDetail | undefined): number | null {
  const index = JOB_STEPS.findIndex((step) => detail?.stage && step.stages.includes(detail.stage));
  return index < 0 ? null : index;
}

/**
 * The API has runs, not jobs. A run's latest video is its current job; earlier uploads recorded in this browser are
 * listed as failed, because a video can only be replaced after it failed.
 */
export function jobsFromRun(run: RunSummary, meta: ProjectMeta, detail?: RunDetail, now = Date.now()): Job[] {
  if (run.status === 'created') return [];
  const uploads = meta.uploads.length > 0 ? meta.uploads : [run.created_at];
  const total = uploads.length;

  return uploads.map((startedAt, index) => {
    const isLatest = index === total - 1;
    let state: JobState = 'failed';
    if (isLatest) {
      if (run.status === 'queued') state = 'queued';
      else if (run.status === 'processing') {
        state = now - Date.parse(startedAt) > STUCK_AFTER_MS ? 'stuck' : 'active';
      } else if (run.status !== 'failed') state = 'completed';
    }
    return {
      id: total > 1 ? `${jobId(run.run_id)}-${index + 1}` : jobId(run.run_id),
      runId: run.run_id,
      name: run.project_name,
      category: meta.category,
      styleLabel: meta.style ?? STYLE_NOT_SET,
      state,
      startedAt,
      finishedAt: state === 'completed' ? run.converted_at : null,
      step: isLatest && state !== 'completed' && state !== 'queued' ? stepOf(detail) : null,
      number: index + 1,
      total,
      isReplaced: !isLatest,
      isFromForm: isFromForm(run),
    };
  });
}

export type StepState = 'done' | 'current' | 'waiting' | 'unknown';

export function stepStates(job: Job): StepState[] {
  return JOB_STEPS.map((_, index) => {
    if (job.state === 'completed') return 'done';
    if (job.state === 'queued') return 'waiting';
    if (job.step === null) return 'unknown';
    if (index < job.step) return 'done';
    return index === job.step ? 'current' : 'waiting';
  });
}

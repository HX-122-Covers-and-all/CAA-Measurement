import type { RunStatus, RunSummary } from '@/types/api';
import type { ProjectFile, SavedMeasurementData } from '@/types/projectFile';
import data from './mockProjects.json';

/**
 * Turns mockProjects.json into runs and project details. Its times are "hours ago", counted from when the page was
 * loaded, so running jobs keep running and the date filters always have something to show.
 */

/** One entry of mockProjects.json. */
interface MockProject {
  id: string;
  category: string | null;
  style: string | null;
  specialistId: string | null;
  salesRepId: string | null;
  customer: string;
  status: RunStatus;
  /** Folder in /public/test-data with the model and video to use. */
  scan?: string;
  createdHoursAgo: number;
  /** One per uploaded video, oldest first. All but the last count as failed. */
  uploadsHoursAgo: number[];
  convertedHoursAgo?: number;
  savedHoursAgo?: number;
  /** Where a processing run is, or a failed one stopped. It stays there. */
  stage?: string;
  progress?: number;
  error?: string;
  measurementData?: SavedMeasurementData;
}

export interface MockRun
  extends Pick<RunSummary, 'category' | 'style' | 'specialist_id' | 'sales_rep_id' | 'completed_at' | 'uploads'> {
  run_id: string;
  project_name: string;
  status: RunStatus;
  created_at: string;
  converted_at: string | null;
  saved_at: string | null;
  /** Set for videos uploaded in the app, which are "processed" in a few seconds. */
  processing_started_at: number | null;
  has_video: boolean;
  metadata: ProjectFile | null;
  scan: string | null;
  stage: string | null;
  progress: number | null;
  error: string | null;
}

/** Read on demand, so that release builds leave the JSON out. */
const projects = () => data.projects as unknown as readonly MockProject[];

let loadedAt: number | null = null;

function ago(hours: number): string {
  loadedAt ??= Date.now();
  return new Date(loadedAt - hours * 3_600_000).toISOString();
}

export function seedRuns(): MockRun[] {
  return projects().map((p) => {
    const savedAt = p.savedHoursAgo === undefined ? null : ago(p.savedHoursAgo);
    return {
      run_id: p.id,
      project_name: p.customer,
      status: p.status,
      created_at: ago(p.createdHoursAgo),
      converted_at: p.convertedHoursAgo === undefined ? null : ago(p.convertedHoursAgo),
      saved_at: savedAt,
      processing_started_at: null,
      has_video: p.uploadsHoursAgo.length > 0,
      metadata:
        p.measurementData && savedAt
          ? { projectName: p.customer, savedAt, displayUnit: 'in', measurementData: p.measurementData }
          : null,
      scan: p.scan ?? null,
      stage: p.stage ?? null,
      progress: p.progress ?? null,
      error: p.error ?? null,
      category: p.category,
      style: p.style,
      specialist_id: p.specialistId,
      sales_rep_id: p.salesRepId,
      completed_at: null,
      uploads: p.uploadsHoursAgo.map(ago),
    };
  });
}

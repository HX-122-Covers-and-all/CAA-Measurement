import type { RunStatus } from '@/types/api';
import type { ProjectFile, SavedMeasurementData } from '@/types/projectFile';
import type { ProjectMeta } from '@/types/projectMeta';
import data from './mockProjects.json';

/**
 * Turns mockProjects.json into runs and project details. Its times are "hours ago", counted from when the page was
 * loaded, so running jobs keep running and the date filters always have something to show.
 */

/** One entry of mockProjects.json. */
interface MockProject extends Pick<ProjectMeta, 'category' | 'style' | 'specialistId' | 'salesRepId'> {
  id: string;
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

export interface MockRun {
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

/** Shared by runs and details: a save's time has to be the same in both. */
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
    };
  });
}

export function seedMeta(): Record<string, ProjectMeta> {
  return Object.fromEntries(
    projects().map((p) => {
      const calibration = p.measurementData?.calibration;
      const isSet = !!(calibration?.calA && calibration.calB && calibration.calLength);
      return [
        p.id,
        {
          category: p.category,
          style: p.style,
          specialistId: p.specialistId,
          salesRepId: p.salesRepId,
          uploads: p.uploadsHoursAgo.map(ago),
          scale: p.savedHoursAgo === undefined ? null : { savedAt: ago(p.savedHoursAgo), isSet },
        },
      ];
    }),
  );
}

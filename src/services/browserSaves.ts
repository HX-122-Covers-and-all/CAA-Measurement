import type { ProjectFile } from '@/types/projectFile';

/**
 * Calibration and measurements, kept in this browser until the backend can save them
 * (its `POST /projects/{id}/save` is planned, not built).
 *
 * One entry per project, holding one save per model: points measured on one model are wrong on another.
 */
const STORAGE_PREFIX = 'itwin.projectSave.';

type Saves = Record<string, ProjectFile>;

/** The model's path in storage. The rest of the link is a signature that changes on every request. */
const modelKey = (modelUrl: string) => new URL(modelUrl, 'http://localhost').pathname;

function readAll(runId: string): Saves {
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_PREFIX + runId) ?? '{}') as Saves | null) ?? {};
  } catch {
    return {};
  }
}

export function readSave(runId: string, modelUrl: string): ProjectFile | null {
  return readAll(runId)[modelKey(modelUrl)] ?? null;
}

export function lastSavedAt(runId: string): string | null {
  return Object.values(readAll(runId)).map((file) => file.savedAt).sort().at(-1) ?? null;
}

export function writeSave(runId: string, modelUrl: string, file: ProjectFile): void {
  const saves = { ...readAll(runId), [modelKey(modelUrl)]: file };
  try {
    localStorage.setItem(STORAGE_PREFIX + runId, JSON.stringify(saves));
  } catch {
    throw new Error('This browser has no space left to save the measurements. Export them as CSV instead.');
  }
}

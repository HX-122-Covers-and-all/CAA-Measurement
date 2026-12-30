import { EMPTY_META, type ProductCategory, type ProjectMeta } from '@/types/projectMeta';
import { CATEGORIES } from '@/config/products';
import { readJson, writeText } from './browserStorage';
import { mockProjectMetaApi } from './mock/mockProjectMetaApi';
import { USE_MOCK_API } from './runsApi';

export interface ProjectMetaApi {
  list(): Promise<Record<string, ProjectMeta>>;
  /** Changes some fields of one project and returns all of them. */
  update(runId: string, patch: Partial<ProjectMeta>): Promise<ProjectMeta>;
}

export const PROJECT_META_KEY = 'caa.projectMeta.v1';

const text = (value: unknown) => (typeof value === 'string' && value ? value : null);

function parseMeta(raw: unknown): ProjectMeta {
  const m = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const scale = m.scale as { savedAt?: unknown; isSet?: unknown } | null | undefined;
  return {
    category: CATEGORIES.some((c) => c.id === m.category) ? (m.category as ProductCategory) : null,
    style: text(m.style),
    specialistId: text(m.specialistId),
    salesRepId: text(m.salesRepId),
    uploads: Array.isArray(m.uploads) ? m.uploads.filter((u): u is string => typeof u === 'string') : [],
    scale: scale && typeof scale.isSet === 'boolean' ? { savedAt: text(scale.savedAt), isSet: scale.isSet } : null,
  };
}

function readAll(): Record<string, ProjectMeta> {
  const raw = readJson(PROJECT_META_KEY);
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).map(([runId, meta]) => [runId, parseMeta(meta)]));
}

/** Keeps it in this browser only. Replace with a version that calls the backend once there is one. */
export const browserProjectMetaApi: ProjectMetaApi = {
  async list() {
    return readAll();
  },

  async update(runId, patch) {
    // Read again first: another tab may have changed other projects.
    const all = readAll();
    const next = { ...EMPTY_META, ...all[runId], ...patch };
    writeText(PROJECT_META_KEY, JSON.stringify({ ...all, [runId]: next }));
    return next;
  },
};

/** The one place to switch project details to a real backend. */
export const projectMetaApi: ProjectMetaApi = USE_MOCK_API ? mockProjectMetaApi : browserProjectMetaApi;

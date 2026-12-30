import { EMPTY_META, type ProjectMeta } from '@/types/projectMeta';
import { readJson, writeText } from '../browserStorage';
import type { ProjectMetaApi } from '../projectMetaApi';
import { seedMeta } from './mockSeed';

export const MOCK_META_KEY = 'caa.mock.projectMeta.v1';

type Changes = Record<string, Partial<ProjectMeta>>;

const readChanges = () => (readJson(MOCK_META_KEY) ?? {}) as Changes;

/** Project details from mockProjects.json, with the fields changed in this browser on top. */
export const mockProjectMetaApi: ProjectMetaApi = {
  async list() {
    const all = seedMeta();
    for (const [runId, change] of Object.entries(readChanges())) all[runId] = { ...EMPTY_META, ...all[runId], ...change };
    return all;
  },

  async update(runId, patch) {
    const changes = readChanges();
    const change = { ...changes[runId], ...patch };
    writeText(MOCK_META_KEY, JSON.stringify({ ...changes, [runId]: change }));
    return { ...EMPTY_META, ...seedMeta()[runId], ...change };
  },
};

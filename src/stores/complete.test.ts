import { runInAction } from 'mobx';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunsApi } from '@/services/runsApi';
import type { RunDetail } from '@/types/api';
import type { Role } from '@/types/auth';
import type { SavedMeasurement } from '@/types/projectFile';
import { RootStore } from './RootStore';

const line = (id: string, x: number): SavedMeasurement => ({ id, name: id, colorIndex: 0, visible: true, a: [0, 0, 0], b: [x, 0, 0] });
const file = (...measurements: SavedMeasurement[]) => ({
  displayUnit: 'cm',
  measurementData: {
    version: 2,
    calibration: { calA: [0, 0, 0], calB: [1, 0, 0], calLength: 100, calUnit: 'cm', calMode: 'euclidean' },
    measurements,
  },
});

async function open(role: Role, ...measurements: SavedMeasurement[]) {
  const server = {
    run: { run_id: 'r', project_name: 'Ann', status: 'saved', saved_at: '2026-12-01T10:00:00Z', json_url: 'j', scale_set: true, completed_at: null } as RunDetail,
    file: file(...measurements) as unknown,
  };
  const save = vi.fn(async (_id: string, saved: unknown) => {
    server.file = saved;
    server.run = { ...server.run, saved_at: '2026-12-01T11:00:00Z', completed_at: null };
    return { run_id: 'r', status: 'saved' as const, saved_at: server.run.saved_at! };
  });
  const setCompleted = (completed_at: string | null) => async () => (server.run = { ...server.run, completed_at });
  const root = new RootStore({
    api: {
      get: async () => server.run,
      fetchProjectFile: async () => server.file,
      save,
      complete: vi.fn(setCompleted('2026-12-01T12:00:00Z')),
      reopen: vi.fn(setCompleted(null)),
    } as unknown as RunsApi,
  });
  runInAction(() => (root.auth.user = { id: `${role}-1`, name: role, email: '', role }));
  await root.project.open('r');
  await root.meta.load('r');
  runInAction(() => (root.model.isLoaded = true));
  return { root, server, save };
}

describe('marking as complete', () => {
  it('needs a measurement', async () => {
    const { root } = await open('specialist');
    expect(root.workspace.step).toBe('measure');
    expect(root.project.completeBlocker).toMatch(/at least one/);
  });

  it('waits for a measurement that has only a name, and for the save', async () => {
    const { root } = await open('specialist', line('Width', 1));
    expect(root.project.completeBlocker).toBeNull();
    root.measurements.startNew();
    expect(root.project.completeBlocker).toMatch(/no dimension yet/);
    root.measurements.placePoint([0, 0, 0]);
    expect(root.project.completeBlocker).toMatch(/no dimension yet/);
    root.measurements.placePoint([0, 2, 0]);
    expect(root.project.completeBlocker).toMatch(/Save your changes/);
    await root.project.save();
    expect(root.project.completeBlocker).toBeNull();
  });

  it('asks first, then completes, reopens, and reopens after a changed dimension', async () => {
    const { root } = await open('specialist', line('Width', 1));
    root.project.askToComplete();
    expect(root.project.isCompleted).toBe(false);
    root.ui.confirm();
    await vi.waitFor(() => expect(root.project.isCompleted).toBe(true));
    expect(root.api.complete).toHaveBeenCalledWith('r', 'specialist-1');
    await root.project.reopen();
    expect(root.project.isCompleted).toBe(false);
    root.project.askToComplete();
    root.ui.confirm();
    await vi.waitFor(() => expect(root.project.isCompleted).toBe(true));
    root.measurements.movePoint('Width', 'b', [3, 0, 0]);
    await root.project.save();
    expect(root.project.isCompleted).toBe(false);
  });
});

describe('a Sales Rep', () => {
  let opened: Awaited<ReturnType<typeof open>>;
  beforeEach(async () => {
    opened = await open('sales', line('Width', 1));
  });

  it('looks at the dimensions without changing or saving anything', async () => {
    const { root, save } = opened;
    expect(root.workspace.step).toBe('measure');
    expect(root.measurements.formatValue(root.measurements.items[0])).toBe('100.0 cm');
    root.measurements.toggleVisible('Width');
    expect([root.project.hasUnsavedChanges, root.project.canSave, root.project.canComplete]).toEqual([false, false, false]);
    expect(root.workspace.canOpenStep('calibrate')).toBe(false);
    await root.project.save();
    expect(save).not.toHaveBeenCalled();
  });

  it('sees what the specialist saves meanwhile', async () => {
    const { root, server } = opened;
    server.file = file(line('Width', 2), line('Depth', 1));
    server.run = { ...server.run, saved_at: '2026-12-01T10:05:00Z', completed_at: '2026-12-01T10:06:00Z' };
    await root.project.sync('r');
    expect(root.measurements.items.map((m) => root.measurements.formatValue(m))).toEqual(['200.0 cm', '100.0 cm']);
    expect(root.project.isCompleted).toBe(true);
  });
});

it('does not throw away or silently replace changes when two people save', async () => {
  const { root, server, save } = await open('specialist', line('Width', 1));
  root.measurements.movePoint('Width', 'b', [5, 0, 0]);
  server.run = { ...server.run, saved_at: '2026-12-01T10:05:00Z' };
  await root.project.sync('r');
  expect(root.project.isChangedElsewhere).toBe(true);
  expect(root.measurements.formatValue(root.measurements.items[0])).toBe('500.0 cm');
  await root.project.save();
  expect(save).not.toHaveBeenCalled();
  root.ui.confirm();
  await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
});

it('says so when other people\'s changes no longer arrive', async () => {
  const { root, server } = await open('sales', line('Width', 1));
  const run = server.run;
  Object.defineProperty(server, 'run', { configurable: true, get: () => { throw new Error('The database is older'); } });
  await root.project.sync('r');
  expect(root.project.syncError).toBeNull();
  await root.project.sync('r');
  expect(root.project.syncError).toMatch(/database is older/);
  Object.defineProperty(server, 'run', { configurable: true, value: run });
  await root.project.sync('r');
  expect(root.project.syncError).toBeNull();
});

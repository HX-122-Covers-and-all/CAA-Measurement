import { beforeEach, describe, expect, it } from 'vitest';
import type { Vec3 } from '@/types/geometry';
import { polylineLength } from '@/utils/entityMetrics';
import { distance } from '@/utils/geometry';
import { buildProjectFile, parseProjectFile } from '@/utils/projectFile';
import { fitSpline, splineCurve, splineLength } from '@/utils/spline';
import { RootStore } from './RootStore';

const A: Vec3 = [0, 0, 0];
const MID: Vec3 = [0.5, 0.2, 0];
const B: Vec3 = [1, 0, 0];
/** The spline after clicking A, MID and B, and its control point. */
const FITTED = fitSpline([A, MID, B]);
const CONTROL = FITTED.controls[0];

function calibratedStore(): RootStore {
  const root = new RootStore();
  root.calibration.load({ calA: [0, 0, 0], calB: [1, 0, 0], calLength: 100, calUnit: 'cm', calMode: 'euclidean' });
  root.workspace.setDisplayUnit('cm');
  return root;
}

function placeSpline(root: RootStore, points: Vec3[] = [A, MID, B]) {
  root.measurements.startNewSpline();
  for (const point of points) root.measurements.placePoint(point);
  root.measurements.finishSpline();
  return root.measurements.items[root.measurements.items.length - 1];
}

const nearest = (path: Vec3[], p: Vec3) => Math.min(...path.map((q) => distance(p, q)));
const through = (clicks: Vec3[]) => splineCurve(clicks[0], fitSpline(clicks), clicks[clicks.length - 1]);
const lone = (control: Vec3) => ({ controls: [control], knots: [] });

describe('splineCurve', () => {
  it('runs from end to end, heading for the control point without reaching it', () => {
    const path = splineCurve(A, lone(MID), B);
    expect([path[0], path[path.length - 1]]).toEqual([A, B]);
    expect(nearest(path, MID)).toBeCloseTo(0.1, 12); // half as high as the control point
    expect(path[1][1] / path[1][0]).toBeCloseTo(MID[1] / MID[0], 1);
  });

  it('is the straight distance when flat, and longer the farther the control point is pulled out', () => {
    const lengths = [0, 0.1, 0.2, 0.4].map((y) => splineLength(A, lone([0.5, y, 0]), B));
    expect(lengths[0]).toBeCloseTo(1, 12);
    for (let i = 1; i < lengths.length; i++) expect(lengths[i]).toBeGreaterThan(lengths[i - 1]);
  });
});

describe('fitSpline', () => {
  const wave = (count: number): Vec3[] => Array.from({ length: count }, (_, i) => [i, Math.sin(i), Math.cos(i / 2)]);

  it.each([3, 4, 5, 6, 12, 40])('passes through all of %i clicks, with a control point per click between the ends', (count) => {
    const clicks = wave(count);
    expect(fitSpline(clicks).controls).toHaveLength(count - 2);
    const path = through(clicks);
    for (const click of clicks) expect(nearest(path, click)).toBeLessThan(0.03);
  });

  it('stays close to very unevenly spaced clicks', () => {
    const clicks: Vec3[] = [[0, 0, 0], [0.01, 0.01, 0], [0.02, 0, 0], [1, 0.2, 0], [1.01, 0.2, 0], [2, 0, 0]];
    const path = through(clicks);
    expect(Math.max(...path.map(([, y]) => Math.abs(y)))).toBeLessThan(0.25);
    // The straight lines between the clicks add up to about 2.04.
    expect(polylineLength(path)).toBeLessThan(2.2);
  });

  it('measures a half circle more exactly with more clicks', () => {
    const errorOf = (count: number) => {
      const clicks = Array.from({ length: count }, (_, i): Vec3 => {
        const angle = (Math.PI * i) / (count - 1);
        return [Math.cos(angle), Math.sin(angle), 0];
      });
      return Math.abs(splineLength(clicks[0], fitSpline(clicks), clicks[count - 1]) / Math.PI - 1);
    };
    expect(errorOf(3)).toBeLessThan(0.07);
    expect(errorOf(5)).toBeLessThan(0.01);
    expect(errorOf(7)).toBeLessThan(0.002);
  });

  it('gives two clicks a straight line that can be bent from its middle', () => {
    expect(fitSpline([A, B])).toEqual(lone([0.5, 0, 0]));
  });

  it('stays finite when points coincide or the curve closes', () => {
    for (const clicks of [[A], [A, A], [A, A, B], [A, B, B], [A, B, A], [A, MID, B, A]]) {
      expect(through(clicks).flat().every(Number.isFinite)).toBe(true);
    }
  });
});

describe('Spline measurement', () => {
  let root: RootStore;
  beforeEach(() => {
    root = calibratedStore();
  });
  const current = (id: string) => root.measurements.items.find((m) => m.id === id)!;

  it('ends at the last of any number of clicks when finished', () => {
    const m = placeSpline(root);
    expect(root.measurements.placing).toBeNull();
    expect([m.name, m.a, m.spline, m.b]).toEqual(['Spline 1', A, FITTED, B]);
    expect(root.measurements.formatStraight(m)).toBe('100.0 cm');
    expect(root.measurements.formatValue(m)).toBe(`${(100 * splineLength(A, FITTED, B)).toFixed(1)} cm`);
  });

  it('ignores a second click in the same spot', () => {
    expect(placeSpline(root, [A, A, MID, MID, B]).spline).toEqual(FITTED);
    expect(root.measurements.placing).toBeNull();
  });

  it('keeps taking points until it is finished', () => {
    root.measurements.startNewSpline();
    const clicks: Vec3[] = [A, MID, B, [1.5, 0.3, 0.2], [2, 0, 0]];
    for (const click of clicks) root.measurements.placePoint(click);
    expect(root.measurements.isPlacing).toBe(true);
    root.measurements.finishSpline();
    const m = root.measurements.selected!;
    expect(root.measurements.isPlacing).toBe(false);
    expect([m.b, m.spline!.controls.length]).toEqual([clicks[4], 3]);
    root.measurements.moveControl(m.id, 1, [9, 9, 9]);
    const [first, , third] = m.spline!.controls;
    expect(current(m.id).spline!.controls).toEqual([first, [9, 9, 9], third]);
  });

  it('is discarded when finished with fewer than two points', () => {
    for (const clicks of [[], [A]]) {
      placeSpline(root, clicks);
      expect([root.measurements.items.length, root.measurements.isPlacing]).toEqual([0, false]);
    }
  });

  it('is discarded when cancelled after two clicks', () => {
    root.measurements.startNewSpline();
    root.measurements.placePoint(A);
    root.measurements.placePoint(MID);
    root.measurements.cancelPlacing();
    expect(root.measurements.items).toHaveLength(0);
  });

  it.each(['a', 'control', 'b'] as const)('point %s can be dragged on its own, and undone', (end) => {
    const m = placeSpline(root);
    const start = end === 'control' ? CONTROL : m[end]!;
    const to: Vec3 = [start[0], start[1] + 0.3, 0.1];
    root.viewer.startDrag(end === 'control' ? { kind: 'control', id: m.id, index: 0 } : { kind: 'measurement', id: m.id, end }, start);
    root.viewer.dragTo(to);
    root.viewer.endDrag();
    const points = { a: A, control: CONTROL, b: B, [end]: to };
    const moved = current(m.id);
    expect({ a: moved.a, control: moved.spline!.controls[0], b: moved.b }).toEqual(points);
    root.history.undo();
    const undone = current(m.id);
    expect({ a: undone.a, control: undone.spline!.controls[0], b: undone.b }).toEqual({ a: A, control: CONTROL, b: B });
  });

  it('is the same after saving and opening the project', () => {
    const m = placeSpline(root, [A, MID, B, [1.5, 0.3, 0.2], [2, 0, 0]]);
    const file = buildProjectFile('test', { version: 2, calibration: root.calibration.toJSON(), ...root.measurements.toJSON() }, 'cm');
    const { data } = parseProjectFile(JSON.parse(JSON.stringify(file)))!;
    const reopened = calibratedStore();
    reopened.measurements.load(data.measurements, data.nextColorIndex);
    expect(reopened.measurements.items[0]).toEqual(m);
  });
});

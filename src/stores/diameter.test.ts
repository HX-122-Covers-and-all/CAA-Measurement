import { beforeEach, describe, expect, it } from 'vitest';
import type { Vec3 } from '@/types/geometry';
import { buildProjectFile, parseProjectFile } from '@/utils/projectFile';
import { onCircle } from '@/test/scene';
import { RootStore } from './RootStore';

const deg = (d: number) => (d * Math.PI) / 180;
const dist = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/** A store calibrated so one scene unit is one metre (A to B is 1 unit, entered as 100 cm), showing centimetres. */
function calibratedStore(): RootStore {
  const root = new RootStore();
  root.calibration.load({ calA: [0, 0, 0], calB: [1, 0, 0], calLength: 100, calUnit: 'cm', calMode: 'euclidean' });
  root.workspace.setDisplayUnit('cm');
  return root;
}

/** Places a diameter through three clicked points and returns it. */
function placeDiameter(root: RootStore, points: Vec3[]) {
  root.measurements.startNewCircle();
  for (const point of points) root.measurements.placePoint(point);
  return root.measurements.items[root.measurements.items.length - 1];
}

describe('Diameter measurement', () => {
  let root: RootStore;
  beforeEach(() => {
    root = calibratedStore();
  });

  it('three clicks on a 50 cm circle give its centre, its edge point and 50.0 cm', () => {
    const clicks = [onCircle(0.25, deg(0)), onCircle(0.25, deg(110)), onCircle(0.25, deg(230))];
    const m = placeDiameter(root, clicks);
    expect(root.measurements.placing).toBeNull(); // placing ends after the third click
    expect(dist(m.a!, [0, 0, 0])).toBeLessThan(1e-12); // centre
    expect(m.b).toEqual(clicks[2]); // edge point is the last click
    expect(root.measurements.formatValue(m)).toBe('50.0 cm');
  });

  it('shows the same diameter in every display unit', () => {
    const m = placeDiameter(root, [onCircle(0.5, 0), onCircle(0.5, deg(90)), onCircle(0.5, deg(200))]);
    const expected = { m: '1.00 m', cm: '100.0 cm', mm: '1000.0 mm', in: '39.4 in', ft: '3.28 ft' } as const;
    for (const [unit, text] of Object.entries(expected)) {
      root.workspace.setDisplayUnit(unit as keyof typeof expected);
      expect(root.measurements.formatValue(m)).toBe(text);
    }
  });

  it('refuses a third click in line with the first two, and waits for another', () => {
    root.measurements.startNewCircle();
    root.measurements.placePoint([0, 0, 0]);
    root.measurements.placePoint([1, 0, 0]);
    root.measurements.placePoint([2, 0, 0]); // in line: no circle
    const placing = root.measurements.placing!;
    expect(placing).not.toBeNull();
    expect(placing.circle!.points).toHaveLength(2);
    expect(placing.a).toBeNull();
    root.measurements.placePoint([1, 1, 0]); // a usable third point
    expect(root.measurements.placing).toBeNull();
  });

  it('shows no value until the model is calibrated', () => {
    const uncalibrated = new RootStore();
    const m = placeDiameter(uncalibrated, [onCircle(1, 0), onCircle(1, deg(90)), onCircle(1, deg(180))]);
    expect(uncalibrated.measurements.formatValue(m)).toBe('—');
  });

  it('keeps all three clicked points, and dragging any one moves the centre while the other two stay', () => {
    const clicks = [onCircle(0.25, 0), onCircle(0.25, deg(120)), onCircle(0.25, deg(240))];
    for (const index of [0, 1, 2]) {
      const m = placeDiameter(root, clicks);
      expect(m.circle!.points).toEqual(clicks);
      const current = () => root.measurements.items.find((item) => item.id === m.id)!;
      const to = onCircle(0.4, deg(120 * index), 0.1); // farther out and off the old plane

      root.viewer.startDrag({ kind: 'circlePoint', id: m.id, index }, clicks[index]);
      root.viewer.dragTo(onCircle(0.3, deg(120 * index)));
      root.viewer.dragTo(to);
      root.viewer.endDrag();

      const dragged = current();
      expect(dragged.circle!.points).toEqual(clicks.map((p, i) => (i === index ? to : p)));
      expect(dragged.b).toEqual(dragged.circle!.points[2]);
      expect(dist(dragged.a!, m.a!)).toBeGreaterThan(0.01); // the centre followed
      const radius = dist(dragged.a!, dragged.b!);
      for (const p of dragged.circle!.points) expect(dist(dragged.a!, p)).toBeCloseTo(radius, 9);

      root.history.undo();
      expect(current().circle!.points).toEqual(clicks);
      expect(dist(current().a!, m.a!)).toBeLessThan(1e-12);
      expect(root.measurements.formatValue(current())).toBe('50.0 cm');
    }
  });

  it('ignores a drag step that puts the three points in line, and carries on from the next one', () => {
    const m = placeDiameter(root, [[0, 0, 0], [1, 0, 0], [0.5, 0.5, 0]]);
    const current = () => root.measurements.items.find((item) => item.id === m.id)!;
    root.viewer.startDrag({ kind: 'circlePoint', id: m.id, index: 2 }, m.b!);
    root.viewer.dragTo([0.5, 0, 0]);
    expect(current()).toBe(m);
    root.viewer.dragTo([0.5, -0.5, 0]);
    expect(current().b).toEqual([0.5, -0.5, 0]);
    root.viewer.endDrag();
  });

  it('a drag step to the same spot changes nothing (no needless re-render)', () => {
    const m = placeDiameter(root, [onCircle(0.25, 0), onCircle(0.25, deg(120)), onCircle(0.25, deg(240))]);
    root.viewer.startDrag({ kind: 'circlePoint', id: m.id, index: 0 }, m.circle!.points[0]);
    root.viewer.dragTo([0.3, 0, 0]);
    const afterMove = root.measurements.items.find((item) => item.id === m.id);
    root.viewer.dragTo([0.3, 0, 0]); // same coordinates, new array, as the drag code produces
    expect(root.measurements.items.find((item) => item.id === m.id)).toBe(afterMove);
    root.viewer.endDrag();
  });

  it('opens a circle saved after the old resize at its saved size, with its three points on it', () => {
    const m = placeDiameter(root, [onCircle(0.25, 0), onCircle(0.25, deg(120)), onCircle(0.25, deg(240))]);
    const { measurements, nextColorIndex } = root.measurements.toJSON();
    // The old edge handle moved only `b`, here onto the direction of the first click.
    root.measurements.load([{ ...measurements[0], b: onCircle(0.3, 0) }], nextColorIndex);
    const loaded = root.measurements.items.find((item) => item.id === m.id)!;
    expect(root.measurements.formatValue(loaded)).toBe('60.0 cm');
    for (const p of loaded.circle!.points) expect(dist(loaded.a!, p)).toBeCloseTo(0.3, 9);
    const fitted = root.measurements.circleOf(loaded)!;
    expect(dist(fitted.center, loaded.a!)).toBeLessThan(1e-9);
    expect(fitted.radius).toBeCloseTo(0.3, 9);
  });

  it('exports the diameter to CSV with the same value', () => {
    placeDiameter(root, [onCircle(0.25, 0), onCircle(0.25, deg(120)), onCircle(0.25, deg(240))]);
    const row = root.measurements.csv.split('\n').find((line) => line.startsWith('"Diameter 1"'))!;
    const cells = row.split(',');
    expect(cells[1]).toBe('50.00');
    expect(cells.slice(2, 5)).toEqual(['25.00', '50.00', 'cm']);
  });

  it('is the same diameter after saving and opening the project', () => {
    const m = placeDiameter(root, [onCircle(0.25, 0), onCircle(0.25, deg(120)), onCircle(0.25, deg(240))]);
    const { measurements, nextColorIndex } = root.measurements.toJSON();
    const file = buildProjectFile('test', { version: 2, calibration: root.calibration.toJSON(), measurements, nextColorIndex }, 'cm');
    const parsed = parseProjectFile(JSON.parse(JSON.stringify(file)))!;

    const reopened = calibratedStore();
    reopened.measurements.load(parsed.data.measurements, parsed.data.nextColorIndex);
    const loaded = reopened.measurements.items.find((item) => item.id === m.id)!;
    expect(loaded.kind).toBe('circle');
    expect(loaded.circle!.points).toEqual(m.circle!.points);
    expect(reopened.measurements.formatValue(loaded)).toBe('50.0 cm');
  });

  describe('Diameter / Radius choice', () => {
    const place = () => placeDiameter(root, [onCircle(0.25, 0), onCircle(0.25, deg(120)), onCircle(0.25, deg(240))]);
    const current = (id: string) => root.measurements.items.find((item) => item.id === id)!;

    it('reports the diameter by default, and both choices show their values', () => {
      const m = place();
      expect(m.circle!.radius).toBeUndefined();
      expect(root.measurements.formatValue(m)).toBe('50.0 cm');
      expect(root.measurements.formatCircle(m, 'diameter')).toBe('50.0 cm');
      expect(root.measurements.formatCircle(m, 'radius')).toBe('25.0 cm');
    });

    it('choosing Radius reports the radius, and it can be undone', () => {
      const m = place();
      root.measurements.setCircleRadius(m.id, true);
      expect(root.measurements.formatValue(current(m.id))).toBe('25.0 cm');
      root.measurements.setCircleRadius(m.id, true); // choosing it again changes nothing
      root.history.undo();
      expect(root.measurements.formatValue(current(m.id))).toBe('50.0 cm');
    });

    it('keeps the choice when a point of the circle is moved', () => {
      const m = place();
      root.measurements.setCircleRadius(m.id, true);
      root.measurements.moveCirclePoint(m.id, 0, onCircle(0.3, 0));
      expect(current(m.id).circle!.radius).toBe(true);
      expect(root.measurements.formatValue(current(m.id))).toBe(root.measurements.formatCircle(current(m.id), 'radius'));
    });

    it('exports the radius as the value', () => {
      const m = place();
      root.measurements.setCircleRadius(m.id, true);
      const cells = root.measurements.csv.split('\n').find((line) => line.startsWith('"Diameter 1"'))!.split(',');
      expect(cells[1]).toBe('25.00');
    });

    it('keeps Radius after saving and opening the project', () => {
      const m = place();
      root.measurements.setCircleRadius(m.id, true);
      const { measurements, nextColorIndex } = root.measurements.toJSON();
      const file = buildProjectFile('test', { version: 2, calibration: root.calibration.toJSON(), measurements, nextColorIndex }, 'cm');
      const parsed = parseProjectFile(JSON.parse(JSON.stringify(file)))!;
      const reopened = calibratedStore();
      reopened.measurements.load(parsed.data.measurements, parsed.data.nextColorIndex);
      expect(reopened.measurements.formatValue(reopened.measurements.items.find((item) => item.id === m.id)!)).toBe('25.0 cm');
    });
  });
});

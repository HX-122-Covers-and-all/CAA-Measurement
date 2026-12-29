import { describe, expect, it } from 'vitest';
import { labelOffset, type ScreenVec } from './labelPlacement';

const SIZE: ScreenVec = [60, 24];

describe('labelOffset', () => {
  it('sits above a horizontal line, whichever way it was drawn', () => {
    for (const direction of [[100, 0], [-100, 0]] as const) {
      const [x, y] = labelOffset(direction, SIZE);
      expect(x).toBeCloseTo(0);
      expect(y).toBeCloseTo(-20);
    }
  });

  it('sits to the right of a vertical line, clear of its full width', () => {
    for (const direction of [[0, 100], [0, -100]] as const) {
      const [x, y] = labelOffset(direction, SIZE);
      expect(x).toBeCloseTo(38);
      expect(y).toBeCloseTo(0);
    }
  });

  it('keeps every corner of the label off the line at any angle', () => {
    for (let degrees = 0; degrees < 360; degrees += 5) {
      const angle = (degrees * Math.PI) / 180;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const [x, y] = labelOffset([dx, dy], SIZE);
      const sides = [[-30, -12], [30, -12], [-30, 12], [30, 12]].map(([cx, cy]) => dx * (y + cy) - dy * (x + cx));
      expect(Math.min(...sides.map(Math.abs))).toBeGreaterThanOrEqual(7.999);
      expect(new Set(sides.map(Math.sign)).size).toBe(1);
    }
  });

  it('goes to the side facing away from what it should avoid', () => {
    expect(labelOffset([100, 0], SIZE, [0, -50])[1]).toBeCloseTo(20);
    expect(labelOffset([100, 0], SIZE, [0, 50])[1]).toBeCloseTo(-20);
  });

  it('goes above when what it should avoid is on the line itself', () => {
    expect(labelOffset([100, 0], SIZE, [30, 1])[1]).toBeCloseTo(-20);
    expect(labelOffset([100, 0], SIZE, [30, -1])[1]).toBeCloseTo(-20);
  });

  it('goes straight up when the line points at the viewer', () => {
    expect(labelOffset([0, 0], SIZE)).toEqual([0, -20]);
  });
});

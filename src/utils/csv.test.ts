import { describe, expect, it } from 'vitest';
import type { Measurement, SliceCut, SliceResult } from '@/types/measurement';
import { buildMeasurementsCsv } from './csv';
import { splineLength } from './spline';

function line(overrides: Partial<Measurement> = {}): Measurement {
  return {
    id: '1',
    name: 'Height',
    kind: 'line',
    slice: null,
    circle: null,
    spline: null,
    a: [0, 0, 0],
    b: [3, 4, 0],
    colorIndex: 0,
    visible: true,
    selectedAxis: 'euclidean',
    createdAt: 0,
    ...overrides,
  };
}

const circle = (radius: boolean) => line({ name: 'Seat', kind: 'circle', circle: { points: [], radius } });

function curve(loop: boolean, result: Partial<SliceResult> = {}): Measurement {
  const slice = { loop, result: { status: 'ok', arcLength: 6, loopLength: 20, ...result } } as SliceCut;
  return line({ name: 'Back', kind: 'slice', slice });
}

const build = (measurements: Measurement[], metersPerSceneUnit: number | null = 1) =>
  buildMeasurementsCsv({ measurements, metersPerSceneUnit, unit: 'm', calibration: null }).trimEnd().split('\n');

describe('buildMeasurementsCsv', () => {
  it('writes the calibration with its type above the tables', () => {
    const csv = buildMeasurementsCsv({
      measurements: [line()],
      metersPerSceneUnit: 1,
      unit: 'm',
      calibration: { length: 10, unit: 'in', mode: 'y' },
    });
    expect(csv.startsWith('"Calibration",10,in,"vertical"\n\nStraight,,,,,,\n')).toBe(true);
  });

  it('puts Straight, Diameter and Curve side by side, whatever order they were made in', () => {
    expect(build([curve(false), circle(false), line(), line({ name: 'Width', selectedAxis: 'y' })])).toEqual([
      'Straight,,,,,,,,Diameter,,,,,,Curve,,,,',
      'name,value,direct,dx,dy,dz,unit,,name,value,radius,diameter,unit,,name,value,selected points,full curve,unit',
      '"Height",5.00,5.00,3.00,4.00,0.00,m,,"Seat",10.00,5.00,10.00,m,,"Back",6.00,6.00,20.00,m',
      '"Width",4.00,5.00,3.00,4.00,0.00,m,,,,,,,,,,,,',
    ]);
  });

  it('keeps later tables in their columns when an earlier one is shorter', () => {
    const rows = build([line(), circle(true), circle(false)]).map((row) => row.split(','));
    expect(rows.map((row) => row.length)).toEqual([13, 13, 13, 13]);
    expect(rows[3].slice(8)).toEqual(['"Seat"', '10.00', '5.00', '10.00', 'm']);
  });

  it('leaves out the table of a kind that has no visible measurement', () => {
    expect(build([line({ visible: false }), circle(true)])).toEqual([
      'Diameter,,,,',
      'name,value,radius,diameter,unit',
      '"Seat",5.00,5.00,10.00,m',
    ]);
  });

  it('gives a spline only its length along the curve', () => {
    const bent = line({ name: 'Edge', kind: 'spline', spline: { controls: [[1.5, 6, 0]], knots: [] } });
    const length = splineLength(bent.a!, bent.spline!, bent.b!);
    expect(length).toBeGreaterThan(5.5); // the ends are 5 apart
    expect(build([bent])).toEqual(['Spline,,', 'name,value,unit', `"Edge",${length.toFixed(2)},m`]);
  });

  it('leaves the full curve empty when the cut is not a closed loop', () => {
    expect(build([curve(false, { status: 'open', loopLength: null })])[2]).toBe('"Back",6.00,6.00,,m');
    expect(build([curve(true)])[2]).toBe('"Back",20.00,6.00,20.00,m');
  });

  it('leaves lengths empty before calibration', () => {
    expect(build([line()], null)[2]).toBe('"Height",,,,,,m');
  });
});

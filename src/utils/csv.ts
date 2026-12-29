import type { Vec3 } from '@/types/geometry';
import type { Measurement, MeasureMode, Unit } from '@/types/measurement';
import { calibrationMode } from './calibrationModes';
import { axisDelta, distance, segmentLength } from './geometry';
import { sliceLength } from './slice';
import { splineLength } from './spline';
import { sceneToUnit } from './units';

interface MeasurementsCsvInput {
  measurements: readonly Measurement[];
  metersPerSceneUnit: number | null;
  unit: Unit;
  calibration: { length: number; unit: Unit; mode: MeasureMode } | null;
}

/** A measurement with both of its points placed. */
type Placed = Measurement & { a: Vec3; b: Vec3 };

interface Table {
  title: string;
  /** The lengths this kind of measurement can report. */
  lengthColumns: readonly string[];
  includes: (m: Placed) => boolean;
  /** The length chosen on the row, then one per length column, in scene units; null when it can't be measured. */
  lengths: (m: Placed) => { value: number | null; columns: readonly (number | null)[] };
}

/** The tables, left to right. */
const TABLES: readonly Table[] = [
  {
    title: 'Straight',
    lengthColumns: ['direct', 'dx', 'dy', 'dz'],
    includes: (m) => m.kind === 'line',
    lengths: (m) => ({
      value: segmentLength(m.a, m.b, m.selectedAxis),
      columns: [distance(m.a, m.b), axisDelta(m.a, m.b, 'x'), axisDelta(m.a, m.b, 'y'), axisDelta(m.a, m.b, 'z')],
    }),
  },
  {
    title: 'Diameter',
    lengthColumns: ['radius', 'diameter'],
    includes: (m) => m.kind === 'circle',
    lengths: (m) => {
      const radius = distance(m.a, m.b);
      return { value: m.circle?.radius ? radius : 2 * radius, columns: [radius, 2 * radius] };
    },
  },
  {
    title: 'Spline',
    lengthColumns: ['along curve', 'straight'],
    includes: (m) => m.kind === 'spline',
    lengths: ({ a, b, spline }) => {
      const length = spline && splineLength(a, spline, b);
      return { value: length, columns: [length, distance(a, b)] };
    },
  },
  {
    title: 'Curve',
    lengthColumns: ['selected points', 'full curve'],
    includes: (m) => m.kind === 'slice',
    lengths: ({ slice }) => ({
      value: slice && sliceLength(slice),
      columns: [slice && sliceLength({ ...slice, loop: false }), slice && sliceLength({ ...slice, loop: true })],
    }),
  },
];

function quote(text: string): string {
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * CSV of every visible, completed measurement: one table per kind, side by side with an empty column between them.
 * A kind without measurements has no table. Lengths are in `unit`, and empty until the model is calibrated.
 */
export function buildMeasurementsCsv({
  measurements,
  metersPerSceneUnit,
  unit,
  calibration,
}: MeasurementsCsvInput): string {
  const toCell = (sceneLength: number | null) =>
    metersPerSceneUnit === null || sceneLength === null
      ? ''
      : sceneToUnit(sceneLength, metersPerSceneUnit, unit).toFixed(2);

  const lines: string[] = [];
  if (calibration) {
    lines.push(
      ['"Calibration"', calibration.length, calibration.unit, quote(calibrationMode(calibration.mode).name)].join(','),
      '',
    );
  }

  const placed = measurements.filter((m): m is Placed => m.visible && m.a !== null && m.b !== null);
  // Each table as a grid of cells: its title, its header, then a row per measurement.
  const grids = TABLES.flatMap((table) => {
    const rows = placed.filter(table.includes).map((m) => {
      const { value, columns } = table.lengths(m);
      return [quote(m.name), toCell(value), ...columns.map(toCell), unit];
    });
    if (rows.length === 0) return [];
    const header = ['name', 'value', ...table.lengthColumns, 'unit'];
    return [[header.map((_, column) => (column === 0 ? table.title : '')), header, ...rows]];
  });

  // Shorter tables are padded with empty cells, so the ones to their right stay in their columns.
  const height = Math.max(0, ...grids.map((grid) => grid.length));
  for (let row = 0; row < height; row++) {
    lines.push(grids.map((grid) => (grid[row] ?? grid[0].map(() => '')).join(',')).join(',,'));
  }
  return `${lines.join('\n')}\n`;
}

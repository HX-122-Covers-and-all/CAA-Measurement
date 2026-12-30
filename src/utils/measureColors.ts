/**
 * Colours cycled through for measurements, indexed by `Measurement.colorIndex`.
 * Each is dark enough to read as label text on white (WCAG AA).
 */
export const MEASURE_COLORS = ['#2563eb', '#7c3aed', '#0f766e', '#db2777', '#c2410c', '#0e7490'] as const;

/** The two calibration points; the line between them takes A's colour. */
export const CALIBRATION_COLORS = { a: '#2f5bd3', b: '#b45309' } as const;

/** Axis guide colours, matching the viewport gizmo (X red, Y green, Z blue). */
export const AXIS_COLORS = { x: '#dc2626', y: '#16a34a', z: '#2563eb' } as const;

export function measureColor(colorIndex: number): string {
  return MEASURE_COLORS[colorIndex % MEASURE_COLORS.length];
}

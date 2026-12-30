import type { Step } from '@/types/workspace';

export const STEPS: readonly { id: Step; label: string }[] = [
  { id: 'upload', label: 'Load Model' },
  { id: 'calibrate', label: 'Set Calibration' },
  { id: 'measure', label: 'Measure' },
];

export const UPLOAD_STAGES = ['Upload video', 'Create 3D model', 'Load model'] as const;

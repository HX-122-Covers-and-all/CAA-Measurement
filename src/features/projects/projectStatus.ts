import type { BadgeTone } from '@/components/ui/Badge';
import type { RunStatus } from '@/types/api';

export const STATUS_BADGE: Record<RunStatus, { label: string; tone: BadgeTone }> = {
  created: { label: 'No video yet', tone: 'gray' },
  uploading: { label: 'Upload not finished', tone: 'amber' },
  uploaded: { label: 'Waiting for processing', tone: 'blue' },
  extracting: { label: 'Reading video', tone: 'blue' },
  validating: { label: 'Checking video', tone: 'blue' },
  queued: { label: 'Waiting in queue', tone: 'blue' },
  processing: { label: 'Creating 3D model', tone: 'blue' },
  converted: { label: 'Model ready', tone: 'green' },
  saved: { label: 'Saved', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
};

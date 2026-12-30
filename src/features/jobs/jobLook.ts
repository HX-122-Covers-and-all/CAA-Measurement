import type { JobState } from '@/utils/jobs';

export const JOB_LOOK: Record<JobState, { label: string; color: string }> = {
  active: { label: 'Active', color: '#3569c4' },
  queued: { label: 'Queued', color: '#a7a9ac' },
  completed: { label: 'Completed', color: '#2e7d4f' },
  failed: { label: 'Failed', color: '#b42318' },
  cancelled: { label: 'Cancelled', color: '#6d6e71' },
  stuck: { label: 'Stuck', color: '#b86e00' },
};

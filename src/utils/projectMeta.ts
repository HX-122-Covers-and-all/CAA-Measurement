import { CATEGORIES } from '@/config/products';
import type { RunSummary } from '@/types/api';
import type { ProjectMeta } from '@/types/projectMeta';

export function metaFromRun(run: RunSummary): ProjectMeta {
  return {
    category: CATEGORIES.find((c) => c.id === run.category)?.id ?? null,
    style: run.style ?? null,
    specialistId: run.specialist_id ?? null,
    salesRepId: run.sales_rep_id ?? null,
    uploads: run.uploads ?? (run.queued_at ? [run.queued_at] : []),
    isScaleSet: run.scale_set ?? null,
    completedAt: run.completed_at ?? null,
  };
}

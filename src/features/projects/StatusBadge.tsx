import { Badge } from '@/components/ui/Badge';
import type { RunSummary } from '@/types/api';
import { STATUS_BADGE } from './projectStatus';

export function StatusBadge({ run, isSending }: { run: RunSummary; isSending: boolean }) {
  if (isSending) return <Badge tone="blue">Uploading video</Badge>;
  const { label, tone } = STATUS_BADGE[run.status] ?? { label: run.status, tone: 'gray' };
  return <Badge tone={tone}>{label}</Badge>;
}

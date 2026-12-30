import { Pencil } from 'lucide-react';
import { cn } from '@/utils/cn';

/** Who a project is assigned to; a button for those who can change it. */
export function PersonCell({ role, name, project, onAssign }: { role: string; name: string | null; project: string; onAssign?: () => void }) {
  const text = cn('truncate text-[13px]', name ? 'font-medium text-[#404041]' : 'font-semibold text-[#8a5300]');
  if (!onAssign) return <span className={text}>{name ?? 'Unassigned'}</span>;
  return (
    <button
      type="button"
      onClick={onAssign}
      aria-label={`${role}: ${name ?? 'none'}. Change for ${project}`}
      className={cn(text, 'group/who flex h-8 cursor-pointer items-center gap-1.5 text-left hover:text-brand')}
    >
      <span className="truncate">{name ?? 'Assign'}</span>
      <Pencil
        aria-hidden
        className="size-[13px] shrink-0 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-visible/who:opacity-100"
      />
    </button>
  );
}

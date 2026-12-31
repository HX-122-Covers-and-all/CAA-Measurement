import { observer } from 'mobx-react-lite';
import { Link } from 'react-router';
import { projectPath } from '@/app/routes';
import { ProductShape } from '@/components/ProductShape';
import { pageButton } from '@/components/ui/pageStyles';
import { useStores } from '@/hooks/useStores';
import type { ProjectRow } from '@/stores/ProjectsListStore';
import type { Role } from '@/types/auth';
import { cn } from '@/utils/cn';
import { formatDay } from '@/utils/format';
import type { ProjectStatus } from '@/utils/projectStatus';
import type { AssignableRole } from './AssignDialog';
import { PersonCell } from './PersonCell';
import { projectColumns } from './projectGrid';

const DOT: Record<ProjectStatus, string> = {
  'needs-video': 'bg-[#b42318]',
  'needs-scale': 'bg-[#b86e00]',
  processing: 'bg-[#a7a9ac]',
  checking: 'bg-[#a7a9ac]',
  ready: 'bg-[#eab308]',
  completed: 'bg-[#2e7d4f]',
  failed: 'bg-[#b42318]',
};

type Action = { kind: 'open'; label: string; isUrgent: boolean } | { kind: 'upload' } | { kind: 'wait'; text: string };

/** What the person can do next with a project, or what it is waiting for. */
function actionFor(row: ProjectRow, role: Role | null): Action {
  switch (row.status) {
    case 'needs-video':
      return role === 'specialist' ? { kind: 'wait', text: 'Waiting for video' } : { kind: 'upload' };
    case 'failed':
      return { kind: 'wait', text: 'New form needed' };
    case 'processing':
      return { kind: 'wait', text: 'In progress' };
    case 'completed':
      return { kind: 'open', label: 'View', isUrgent: false };
    case 'ready':
      return { kind: 'open', label: role === 'sales' ? 'View' : 'Measure', isUrgent: false };
    default:
      if (role === 'sales') return { kind: 'wait', text: 'With specialist' };
      if (row.status === 'needs-scale') return { kind: 'open', label: 'Calibrate', isUrgent: true };
      return { kind: 'open', label: 'Open', isUrgent: false };
  }
}

interface ProjectListRowProps {
  row: ProjectRow;
  onAssign: (row: ProjectRow, role: AssignableRole) => void;
  onUpload: (row: ProjectRow) => void;
}

export const ProjectListRow = observer(function ProjectListRow({ row, onAssign, onUpload }: ProjectListRowProps) {
  const { auth, projectsPath } = useStores();
  const isUrgent = row.status === 'needs-video' || row.status === 'needs-scale' || row.status === 'failed';
  const action = actionFor(row, auth.role);
  const columns = projectColumns(auth.role);
  const assign = (role: AssignableRole) => (auth.canAssign ? () => onAssign(row, role) : undefined);

  return (
    <li className={cn(columns.grid, 'group/row border-b border-[#ecedee] px-3 py-[7px] hover:bg-[#fafafa]')}>
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-[46px] w-[60px] shrink-0 items-center justify-center rounded-md bg-surface">
          <ProductShape path={row.shape} className="h-[42px] w-14" />
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span title={row.name} className="truncate text-sm font-semibold">
            {row.name}
          </span>
          <span className="truncate text-[13px] text-ink-muted">{row.styleLabel}</span>
        </div>
      </div>

      <span
        title={row.uploadError ?? undefined}
        className={cn('flex min-w-0 flex-col gap-0.5 text-[13px]', isUrgent ? 'font-semibold' : 'font-medium text-[#404041]')}
      >
        <span className="flex items-center gap-2">
          <span aria-hidden className={cn('size-2 shrink-0 rounded-full', DOT[row.status])} />
          {row.statusLabel}
        </span>
        {row.failure && <span className="pl-4 text-xs font-normal text-ink-muted">{row.failure}</span>}
      </span>

      {columns.showSpecialist && (
        <PersonCell role="Specialist" name={auth.personName(row.meta.specialistId)} project={row.name} onAssign={assign('specialist')} />
      )}
      {columns.showSalesRep && (
        <PersonCell role="Sales rep" name={auth.personName(row.meta.salesRepId)} project={row.name} onAssign={assign('sales')} />
      )}
      <span className="text-[13px] whitespace-nowrap text-ink-muted">{formatDay(row.updatedAt)}</span>

      <div className="flex justify-end">
        {action.kind === 'open' && (
          <Link
            to={projectPath(row.runId, projectsPath)}
            aria-label={`${action.label} ${row.name}`}
            className={pageButton(action.isUrgent ? 'fill' : 'line', 'h-9 w-[124px] px-2')}
          >
            {action.label}
          </Link>
        )}
        {action.kind === 'upload' && (
          <button
            type="button"
            onClick={() => onUpload(row)}
            aria-label={`Upload video for ${row.name}`}
            className={pageButton('fill', 'h-9 w-[124px] px-2')}
          >
            Upload video
          </button>
        )}
        {action.kind === 'wait' && <span className="w-[124px] text-center text-[13px] text-ink-muted">{action.text}</span>}
      </div>
    </li>
  );
});

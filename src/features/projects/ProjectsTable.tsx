import { observer } from 'mobx-react-lite';
import { Box, FolderOpen, Plus, RotateCw, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { StateCard } from '@/components/StateCard';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { IconButton } from '@/components/ui/IconButton';
import { Spinner } from '@/components/ui/Spinner';
import { useStores } from '@/hooks/useStores';
import { isProcessingStatus, type RunSummary } from '@/types/api';
import { formatDateTime } from '@/utils/format';
import { projectPath } from '@/app/routes';
import { StatusBadge } from './StatusBadge';

const COLUMN = 'px-5 py-3 text-left text-xs font-medium text-gray-600';
const CELL = 'px-5 py-3.5 text-sm whitespace-nowrap text-gray-700';

interface ProjectsTableProps {
  onDelete: (run: RunSummary) => void;
}

export const ProjectsTable = observer(function ProjectsTable({ onDelete }: ProjectsTableProps) {
  const { projects, newProject, uploads, projectsPath, isTestData } = useStores();

  if (projects.error) {
    return (
      <StateCard title="Couldn't load projects" text={projects.error}>
        <Button icon={RotateCw} onClick={() => projects.load()}>
          Try again
        </Button>
      </StateCard>
    );
  }

  if (projects.isEmpty) {
    if (projects.search.trim() || projects.status !== 'all') {
      return (
        <StateCard
          title="No matching projects"
          text={projects.search.trim() ? `Nothing matches “${projects.search.trim()}”.` : 'No projects have this status.'}
        />
      );
    }
    return (
      <StateCard title="No projects yet" text="Create a project and upload a video to start measuring.">
        {!isTestData && (
          <Button variant="primary" icon={Plus} onClick={newProject.open}>
            New project
          </Button>
        )}
      </StateCard>
    );
  }

  if (!projects.hasLoaded) {
    return (
      <div className="flex justify-center rounded-xl border border-gray-200 bg-white py-16">
        <Spinner label="Loading projects" className="text-gray-500" />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse">
          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className={COLUMN}>Name</th>
              <th className={COLUMN}>Status</th>
              <th className={COLUMN}>Last saved</th>
              <th className={COLUMN}>Created</th>
              <th className={COLUMN}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className={projects.isLoading ? 'opacity-60' : undefined}>
            {projects.items.map((run) => (
              <tr key={run.run_id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                <td className={`${CELL} font-medium text-gray-900`}>
                  <Link to={projectPath(run.run_id, projectsPath)} className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-gray-100">
                      <Box aria-hidden className="size-4 text-gray-600" />
                    </span>
                    {run.project_name}
                  </Link>
                </td>
                <td className={CELL}>
                  <StatusBadge run={run} isSending={uploads.isSending(run.run_id)} />
                </td>
                <td className={CELL}>{formatDateTime(run.saved_at)}</td>
                <td className={`${CELL} text-gray-600`}>{formatDateTime(run.created_at)}</td>
                <td className={`${CELL} text-right`}>
                  <div className="flex items-center justify-end gap-1">
                    <Link to={projectPath(run.run_id, projectsPath)} className={buttonClasses('secondary', 'sm')}>
                      <FolderOpen aria-hidden className="size-4" />
                      Open
                    </Link>
                    {!isTestData && (
                      <IconButton
                        icon={Trash2}
                        label={isActive(run) ? 'Cancel the video before deleting' : `Delete ${run.project_name}`}
                        size="sm"
                        disabled={isActive(run)}
                        onClick={() => onDelete(run)}
                      />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-5 py-3 text-sm text-gray-600">
        <span>
          Page {projects.page + 1} of {projects.pageCount}
        </span>
        <div className="flex gap-2">
          <Button size="sm" disabled={!projects.canGoBack} onClick={projects.previousPage}>
            Previous
          </Button>
          <Button size="sm" disabled={!projects.canGoForward} onClick={projects.nextPage}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
});

/** The server refuses to delete these. */
function isActive(run: RunSummary): boolean {
  return run.status === 'uploading' || isProcessingStatus(run.status);
}

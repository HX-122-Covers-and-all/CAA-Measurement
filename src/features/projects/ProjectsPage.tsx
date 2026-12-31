import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { DateFilterMenu } from '@/components/DateFilterMenu';
import { EmptyState } from '@/components/EmptyState';
import { FilterMenu } from '@/components/FilterMenu';
import { SearchField } from '@/components/SearchField';
import { pageButton } from '@/components/ui/pageStyles';
import { Spinner } from '@/components/ui/Spinner';
import { CATEGORIES } from '@/config/products';
import { useRunsRefresh } from '@/hooks/useRunsRefresh';
import { useStores } from '@/hooks/useStores';
import type { ProjectRow, StatusTab } from '@/stores/ProjectsListStore';
import type { Role } from '@/types/auth';
import { cn } from '@/utils/cn';
import { AssignDialog, type AssignableRole } from './AssignDialog';
import { NewProjectDialog } from './NewProjectDialog';
import { projectColumns } from './projectGrid';
import { ProjectListRow } from './ProjectListRow';
import { UploadVideoDialog } from './UploadVideoDialog';

const TABS: readonly { id: StatusTab; label: string }[] = [
  { id: 'all', label: 'All projects' },
  { id: 'needs-video', label: 'New video needed' },
  { id: 'needs-scale', label: 'Needs calibration' },
  { id: 'ready', label: 'Ready to measure' },
  { id: 'processing', label: 'Processing' },
  { id: 'completed', label: 'Completed' },
  { id: 'failed', label: 'Failed' },
];

const CATEGORY_OPTIONS = [
  { value: 'all' as const, label: 'All products' },
  ...CATEGORIES.map((c) => ({ value: c.id, label: c.plural })),
];

export const ProjectsPage = observer(function ProjectsPage() {
  const { projects, project, newProject, auth } = useStores();
  const [assigning, setAssigning] = useState<{ row: ProjectRow; role: AssignableRole } | null>(null);
  const [uploading, setUploading] = useState<ProjectRow | null>(null);
  useRunsRefresh();
  useEffect(() => void project.checkHealth(), [project]);

  const tabs = auth.canAssign ? [...TABS, { id: 'unassigned' as const, label: 'Unassigned' }] : TABS;
  const people = (role: Role, all: string, none: string) => [
    { value: 'all', label: all },
    ...auth.peopleWithRole(role).map((p) => ({ value: p.id, label: p.name })),
    { value: 'none', label: none },
  ];
  const rows = projects.visibleRows;
  const columns = projectColumns(auth.role);

  return (
    <div className="flex h-dvh flex-col bg-white text-ink">
      <AppHeader />

      <main className="flex min-h-0 flex-1 flex-col px-4 pt-7 sm:px-10">
        <div className="flex items-end justify-between gap-6">
          <h1 className="text-[28px] leading-tight font-bold tracking-tight">Projects</h1>
          {auth.canCreateProjects && (
            <button type="button" onClick={newProject.open} className={pageButton('fill', 'h-[42px] px-5 text-sm')}>
              New project
            </button>
          )}
        </div>

        <div role="group" aria-label="Status" className="mt-5 flex shrink-0 gap-6 overflow-x-auto overflow-y-hidden border-b border-rule">
          {tabs.map(({ id, label }) => {
            const isCurrent = projects.tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => projects.setTab(id)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-3 text-sm whitespace-nowrap transition-colors hover:text-ink',
                  isCurrent ? 'border-brand font-semibold text-ink' : 'border-transparent font-medium text-ink-muted',
                )}
              >
                {label}
                <span className="text-[13px] font-medium text-ink-muted">{projects.count(id)}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <SearchField
            label="Search projects"
            placeholder="Search by customer or cover style"
            value={projects.search}
            onChange={projects.setSearch}
          />
          <FilterMenu name="Product category" value={projects.category} options={CATEGORY_OPTIONS} onChange={projects.setCategory} className="w-[168px]" />
          {columns.showSpecialist && (
            <FilterMenu
              name="Specialist"
              value={projects.specialist}
              options={people('specialist', 'All specialists', 'No specialist')}
              onChange={projects.setSpecialist}
              className="w-[168px]"
            />
          )}
          {columns.showSalesRep && (
            <FilterMenu
              name="Sales rep"
              value={projects.salesRep}
              options={people('sales', 'All sales reps', 'No sales rep')}
              onChange={projects.setSalesRep}
              className="w-[160px]"
            />
          )}
          <DateFilterMenu name="Date created" todayLabel="Created today" value={projects.created} onChange={projects.setCreated} className="w-[176px]" />
        </div>

        {projects.error && projects.runs.length > 0 && (
          <p role="alert" className="mt-3 text-[13px] text-[#b42318]">
            Not up to date. {projects.error}
          </p>
        )}

        <div className="mt-3.5 min-h-0 flex-1 overflow-auto">
          {!projects.hasLoaded ? (
            <div className="flex justify-center py-16">
              <Spinner label="Loading projects" className="text-ink-muted" />
            </div>
          ) : projects.error && projects.runs.length === 0 ? (
            <EmptyState title="Couldn’t load projects" text={projects.error}>
              <button type="button" onClick={() => projects.load()} className={pageButton('line')}>
                Try again
              </button>
            </EmptyState>
          ) : projects.rows.length === 0 ? (
            <EmptyState
              title="No projects yet"
              text={auth.canCreateProjects ? 'Create a project and add its video to start.' : 'Projects appear here once an Admin assigns them to you.'}
            />
          ) : rows.length === 0 ? (
            <EmptyState title="No projects match">
              <button type="button" onClick={projects.clearFilters} className={pageButton('line')}>
                Clear filters
              </button>
            </EmptyState>
          ) : (
            <div className="min-w-[1016px]">
              <div aria-hidden className={cn(columns.grid, 'sticky top-0 z-10 border-b border-rule-soft bg-white px-3 pb-2 text-xs font-semibold text-ink-muted')}>
                <span>Customer</span>
                <span>Status</span>
                {columns.showSpecialist && <span>Specialist</span>}
                {columns.showSalesRep && <span>Sales rep</span>}
                <span>Updated</span>
              </div>
              <ul>
                {rows.map((row) => (
                  <ProjectListRow key={row.runId} row={row} onAssign={(target, role) => setAssigning({ row: target, role })} onUpload={setUploading} />
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>

      <NewProjectDialog />
      {assigning && <AssignDialog {...assigning} onClose={() => setAssigning(null)} />}
      {uploading && <UploadVideoDialog row={uploading} onClose={() => setUploading(null)} />}
    </div>
  );
});

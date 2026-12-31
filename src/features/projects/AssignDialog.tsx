import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { PageDialog } from '@/components/ui/PageDialog';
import { pageButton } from '@/components/ui/pageStyles';
import { categoryLabel } from '@/config/products';
import { useStores } from '@/hooks/useStores';
import { errorMessage } from '@/services/http';
import type { ProjectRow } from '@/stores/ProjectsListStore';
import type { Role } from '@/types/auth';
import { PersonSelect, type PersonOption } from './PersonSelect';

export type AssignableRole = Exclude<Role, 'admin'>;

interface AssignDialogProps {
  row: ProjectRow;
  /** The one role being changed; the other person stays as they are. */
  role: AssignableRole;
  onClose: () => void;
}

/** Mounted while a project is being assigned. */
export const AssignDialog = observer(function AssignDialog({ row, role, onClose }: AssignDialogProps) {
  const { auth, meta } = useStores();
  const isSales = role === 'sales';
  const [chosenId, setChosenId] = useState((isSales ? row.meta.salesRepId : row.meta.specialistId) ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { projects } = useStores();
  const projectsOf = (id: string) => projects.rows.filter((r) => (isSales ? r.meta.salesRepId : r.meta.specialistId) === id).length;
  const people: PersonOption[] = [
    { value: '', label: 'Unassigned' },
    ...auth.peopleWithRole(role).map((p) => ({ value: p.id, label: p.name, projects: projectsOf(p.id) })),
  ];

  // An ID that belongs to nobody in the list counts as unassigned
  const personId = people.some((p) => p.value === chosenId) ? chosenId : '';

  const save = async () => {
    const id = personId || null;
    setError(null);
    setIsSaving(true);
    try {
      await meta.assign(row.runId, isSales ? { salesRepId: id } : { specialistId: id }, auth.user?.id ?? null);
      onClose();
    } catch (cause) {
      setError(errorMessage(cause, 'Could not save the assignment.'));
      setIsSaving(false);
    }
  };

  return (
    <PageDialog
      open
      title={row.name}
      subtitle={categoryLabel(row.meta.category) ?? 'Category not set'}
      onClose={onClose}
      onSubmit={save}
      // Lets the list of people reach past the bottom of the dialog.
      className="max-w-[420px] overflow-visible"
      footer={
        <>
          <button type="button" onClick={onClose} className={pageButton('plain')}>
            Cancel
          </button>
          <button type="submit" disabled={isSaving} className={pageButton('fill')}>
            Save assignment
          </button>
        </>
      }
    >
      <PersonSelect label={isSales ? 'Assign Sales Rep' : 'Assign Measurement Specialist'} value={personId} options={people} onChange={setChosenId} />
      {error && (
        <p role="alert" className="text-[13px] text-[#b42318]">
          {error}
        </p>
      )}
    </PageDialog>
  );
});

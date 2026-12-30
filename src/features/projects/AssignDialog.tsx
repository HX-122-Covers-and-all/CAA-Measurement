import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { PageDialog } from '@/components/ui/PageDialog';
import { pageButton } from '@/components/ui/pageStyles';
import { categoryLabel } from '@/config/products';
import { useStores } from '@/hooks/useStores';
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
  const [personId, setPersonId] = useState((isSales ? row.meta.salesRepId : row.meta.specialistId) ?? '');
  const { projects } = useStores();
  const projectsOf = (id: string) => projects.rows.filter((r) => (isSales ? r.meta.salesRepId : r.meta.specialistId) === id).length;
  const people: PersonOption[] = [
    { value: '', label: 'Unassigned' },
    ...auth.peopleWithRole(role).map((p) => ({ value: p.id, label: p.name, projects: projectsOf(p.id) })),
  ];

  const save = async () => {
    const id = personId || null;
    await meta.update(row.runId, isSales ? { salesRepId: id } : { specialistId: id });
    onClose();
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
          <button type="submit" className={pageButton('fill')}>
            Save assignment
          </button>
        </>
      }
    >
      <PersonSelect label={isSales ? 'Assign Sales Rep' : 'Assign Measurement Specialist'} value={personId} options={people} onChange={setPersonId} />
    </PageDialog>
  );
});

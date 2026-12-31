import type { Role } from '@/types/auth';

const COLUMNS: Record<Role, string> = {
  admin: 'grid-cols-[minmax(200px,1fr)_190px_150px_140px_120px_136px]',
  specialist: 'grid-cols-[minmax(200px,1fr)_190px_140px_120px_136px]',
  sales: 'grid-cols-[minmax(200px,1fr)_190px_150px_120px_136px]',
};

/** Specialists and Sales Reps only see their own projects, so the column with their own name is left out. */
export function projectColumns(role: Role | null) {
  return {
    grid: `grid ${COLUMNS[role ?? 'admin']} items-center gap-4`,
    showSpecialist: role !== 'specialist',
    showSalesRep: role !== 'sales',
  };
}

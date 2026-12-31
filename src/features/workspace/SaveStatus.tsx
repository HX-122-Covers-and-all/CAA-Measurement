import { observer } from 'mobx-react-lite';
import { AlertCircle, Check } from 'lucide-react';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';

export const SaveStatus = observer(function SaveStatus({ className }: { className?: string }) {
  const { project } = useStores();
  const base = cn('items-center gap-1.5 text-sm', className);

  if (project.syncError) {
    return (
      <span role="alert" title={project.syncError} className={cn(base, 'text-red-700')}>
        <AlertCircle aria-hidden className="size-4" />
        Not up to date
      </span>
    );
  }
  if (project.isViewOnly) {
    return (
      <span className={cn(base, 'text-gray-600')}>
        <span aria-hidden className="size-1.5 rounded-full bg-gray-400" />
        View only
      </span>
    );
  }
  if (project.completeError) {
    return (
      <span role="alert" title={project.completeError} className={cn(base, 'max-w-64 text-red-700')}>
        <AlertCircle aria-hidden className="size-4 shrink-0" />
        <span className="truncate">{project.completeError}</span>
      </span>
    );
  }
  if (project.saveError) {
    return (
      <span role="alert" title={project.saveError} className={cn(base, 'text-red-700')}>
        <AlertCircle aria-hidden className="size-4" />
        Couldn't save
      </span>
    );
  }
  if (project.downloadError) {
    return (
      <span role="alert" title={project.downloadError} className={cn(base, 'text-red-700')}>
        <AlertCircle aria-hidden className="size-4" />
        Couldn't download
      </span>
    );
  }
  if (project.isDownloadingModel) return <span className={cn(base, 'text-gray-600')}>Preparing download…</span>;
  if (project.isSaving) return <span className={cn(base, 'text-gray-600')}>Saving…</span>;
  if (project.isChangedElsewhere) {
    return (
      <span role="status" title="Someone else saved this project while you were changing it." className={cn(base, 'text-amber-800')}>
        <AlertCircle aria-hidden className="size-4" />
        Changed by someone else
      </span>
    );
  }
  if (project.hasUnsavedChanges) {
    return (
      <span className={cn(base, 'text-gray-600')}>
        <span aria-hidden className="size-1.5 rounded-full bg-amber-500" />
        Unsaved changes
      </span>
    );
  }
  if (project.hasBeenSaved) {
    return (
      <span className={cn(base, 'text-gray-600')}>
        <Check aria-hidden className="size-4 text-green-700" />
        All changes saved
      </span>
    );
  }
  return null;
});

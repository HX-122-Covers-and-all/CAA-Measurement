import { observer } from 'mobx-react-lite';
import { AlertCircle, Check } from 'lucide-react';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';

export const SaveStatus = observer(function SaveStatus({ className }: { className?: string }) {
  const { project, api } = useStores();
  const base = cn('items-center gap-1.5 text-sm', className);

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
      <span
        className={cn(base, 'text-gray-600')}
        title={api.savesInBrowser ? 'Other people and other browsers cannot see these measurements.' : undefined}
      >
        <Check aria-hidden className="size-4 text-green-700" />
        {api.savesInBrowser ? 'Saved in this browser only' : 'All changes saved'}
      </span>
    );
  }
  return null;
});

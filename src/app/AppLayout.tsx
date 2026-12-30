import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useStores } from '@/hooks/useStores';

export const AppLayout = observer(function AppLayout() {
  const { uploads } = useStores();
  const isUploading = uploads.hasActive;

  // Uploads survive moving between pages, but not closing the tab.
  useEffect(() => {
    if (!isUploading) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isUploading]);

  return (
    <>
      <Outlet />
      <ConfirmDialog />
    </>
  );
});

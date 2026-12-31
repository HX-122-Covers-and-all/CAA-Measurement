import { observer } from 'mobx-react-lite';
import { Outlet } from 'react-router';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useUploadGuard } from '@/hooks/useUploadGuard';

export const AppLayout = observer(function AppLayout() {
  useUploadGuard();
  return (
    <>
      <Outlet />
      <ConfirmDialog />
    </>
  );
});

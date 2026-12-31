import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { LOGIN_PATH } from '@/app/routes';
import { useStores } from '@/hooks/useStores';

const CHECK_INTERVAL_MS = 15_000;

/** Sends signed-out visitors to sign in, then back to the page they asked for. */
export const RequireAuth = observer(function RequireAuth() {
  const { auth, project } = useStores();
  const { pathname } = useLocation();
  // Don't sign out with unsaved measurements
  const mustWait = project.hasUnsavedChanges || project.isSaving;

  useEffect(() => {
    if (mustWait) return;
    auth.checkExpiry();
    const timer = setInterval(auth.checkExpiry, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', auth.checkExpiry);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', auth.checkExpiry);
    };
  }, [auth, mustWait]);

  return auth.user ? <Outlet /> : <Navigate to={LOGIN_PATH} replace state={{ from: pathname }} />;
});

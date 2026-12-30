import { observer } from 'mobx-react-lite';
import { Navigate, Outlet, useLocation } from 'react-router';
import { LOGIN_PATH } from '@/app/routes';
import { useStores } from '@/hooks/useStores';

/** Sends signed-out visitors to sign in, then back to the page they asked for. */
export const RequireAuth = observer(function RequireAuth() {
  const { auth } = useStores();
  const { pathname } = useLocation();
  return auth.user ? <Outlet /> : <Navigate to={LOGIN_PATH} replace state={{ from: pathname }} />;
});

import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useSession, useLogout } from '../features/auth/auth.hooks';
import { restoreSession } from '../features/auth/auth.session';
import { Button, ErrorNotice, FullScreen, Loading } from '../components/ui';
import { errorMessage } from '../lib/errors';
import type { UserRole } from '../features/auth/auth.schemas';

export function homeFor(role: UserRole) {
  return role === 'ADMIN' ? '/admin' : '/dashboard';
}
function SessionUnavailable({ retry }: { retry: () => void }) {

  const logout = useLogout();
  const [error, setError] = useState('');
  return <FullScreen>
    <ErrorNotice>We could not verify your session. Check the connection and try again.</ErrorNotice>
    {error && <ErrorNotice>{error}</ErrorNotice>}
    <Button onClick={retry}>Retry</Button>
    <Button className="secondary" busy={logout.isPending} onClick={async () => {
      setError('');
      try { await logout.mutateAsync(); } catch (e) { setError(errorMessage(e)); } finally { logout.reset(); }
    }}>Sign out</Button>
  </FullScreen>;
}
export function GuestOnly() {
  const auth = useSession();
  if (auth.status === 'checking') return <FullScreen><Loading/></FullScreen>;
  if (auth.status === 'unavailable') return <SessionUnavailable retry={() => void restoreSession()}/>;
  if (auth.status === 'authenticated') {
    if (auth.isError) return <SessionUnavailable retry={() => void auth.refetch()}/>;
    if (!auth.session) return <FullScreen><Loading/></FullScreen>;
    return <Navigate to={homeFor(auth.session.user.role)} replace/>;
  }
  return <Outlet/>;
}
export function RequireAuth() {
  const auth = useSession();
  if (auth.status === 'checking') return <FullScreen><Loading/></FullScreen>;
  if (auth.status === 'unavailable') return <SessionUnavailable retry={() => void restoreSession()}/>;
  if (auth.status === 'anonymous') return <Navigate to="/login" replace/>;
  if (auth.isError) return <SessionUnavailable retry={() => void auth.refetch()}/>;
  if (!auth.session) return <FullScreen><Loading/></FullScreen>;
  if (auth.session.user.status !== 'ACTIVE') return <Navigate to="/forbidden" replace/>;
  return <Outlet/>;
}
export function RequireRole({ role }: { role: UserRole }) {
  const { status, session, isError } = useSession();
  if (status !== 'authenticated' || !session || isError) return <Navigate to="/login" replace/>;
  return session.user.role === role ? <Outlet/> : <Navigate to="/forbidden" replace/>;
}
export function HomeRedirect() {
  const { status, session } = useSession();
  if (status === 'authenticated' && session) return <Navigate to={homeFor(session.user.role)} replace/>;
  return <Navigate to="/login" replace/>;
}

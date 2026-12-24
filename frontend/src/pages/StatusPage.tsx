import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useLogout, useSession } from '../features/auth/auth.hooks';
import { Button, ErrorNotice, FullScreen } from '../components/ui';
import { errorMessage } from '../lib/errors';

export default function StatusPage({ forbidden = false }: { forbidden?: boolean }) {
  const { session } = useSession();
  const logout = useLogout();
  const [error, setError] = useState('');
  const suspended = session?.user.status === 'SUSPENDED';
  return <FullScreen>
    <h1 className="page-title">{forbidden ? 'Access denied' : 'Page not found'}</h1>
    <p className="text-slate-400">{forbidden ? 'Your account does not have permission to view this page.' : 'This page does not exist.'}</p>
    {error && <ErrorNotice>{error}</ErrorNotice>}
    {!suspended && <Link to="/" className="text-emerald-400 hover:underline">Return to home</Link>}
    {session && <Button className="secondary" busy={logout.isPending} onClick={async () => { try { await logout.mutateAsync(); } catch (e) { setError(errorMessage(e)); } finally { logout.reset(); } }}>Sign out</Button>}
  </FullScreen>;
}

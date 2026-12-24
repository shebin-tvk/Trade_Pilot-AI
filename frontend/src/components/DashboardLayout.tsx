import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, UserRound, ShieldCheck, LogOut, Menu, X } from 'lucide-react';
import { Brand, Button, ErrorNotice } from './ui';
import { useLogout, useSession } from '../features/auth/auth.hooks';
import { errorMessage } from '../lib/errors';

export default function DashboardLayout() {
  const { session } = useSession();
  const logout = useLogout();
  const [error, setError] = useState('');
  const [menu, setMenu] = useState(false);
  if (!session) return null;
  const { user } = session;
  const nav = [
    user.role === 'ADMIN'
      ? { to: '/admin', label: 'Admin overview', icon: ShieldCheck }
      : { to: '/dashboard', label: 'Portfolio', icon: LayoutDashboard },
    { to: '/profile', label: 'My account', icon: UserRound },
  ];
  return <div className="min-h-screen lg:grid lg:grid-cols-[245px_minmax(0,1fr)]">
    <aside className="border-b border-slate-800 bg-slate-950/70 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between p-5 lg:py-7"><Brand/><button type="button" className="text-slate-300 lg:hidden" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(v => !v)}>{menu ? <X/> : <Menu/>}</button></div>
      <div className={(menu ? 'flex' : 'hidden') + ' flex-1 flex-col px-4 pb-5 lg:flex'}>
        <nav aria-label="Main navigation" className="mt-3 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setMenu(false)} className={({ isActive }) => 'nav-link ' + (isActive ? 'nav-active' : '')}><Icon size={19}/>{label}</NavLink>)}
        </nav>
        <div className="mt-auto space-y-4 pt-8">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-3"><div className="flex items-center gap-2 text-xs font-medium text-emerald-300"><span className="size-2 rounded-full bg-emerald-400"/> Paper trading mode</div><p className="mt-2 text-xs text-slate-400">No real-money orders.</p></div>
          {error && <ErrorNotice>{error}</ErrorNotice>}
          <Button className="secondary w-full" busy={logout.isPending} onClick={async () => {
            setError('');
            try { await logout.mutateAsync(); } catch (e) { setError(errorMessage(e)); } finally { logout.reset(); }
          }}><LogOut size={17}/> Sign out</Button>
        </div>
      </div>
    </aside>
    <div className="min-w-0">
      <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4 sm:px-8">
        <div><p className="text-xs uppercase tracking-wider text-slate-500">Trading workspace</p><p className="text-sm font-semibold text-slate-200">NSE / BSE · INR</p></div>
        <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-sm font-medium text-white">{user.name}</p><p className="text-xs text-slate-400">{user.role}</p></div><span className="grid size-10 place-items-center rounded-full bg-emerald-400/10 text-sm font-bold text-emerald-300">{user.name.slice(0, 2).toUpperCase()}</span></div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8"><Outlet/></main>
    </div>
  </div>;
}

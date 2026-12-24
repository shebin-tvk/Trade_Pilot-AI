import { ShieldCheck } from 'lucide-react';
import { useAdminCheck } from '../features/auth/auth.hooks';
import { Button, ErrorNotice, Loading } from '../components/ui';
import { errorMessage } from '../lib/errors';

export default function AdminPage() {
  const check = useAdminCheck();
  return <div className="space-y-7">
    <div><h1 className="page-title">Admin overview</h1><p className="mt-2 text-slate-400">TradePilot access control.</p></div>
    <section className="panel max-w-2xl space-y-4">
      <ShieldCheck size={32} className="text-emerald-400"/>
      <h2 className="text-xl font-semibold text-white">Server authorization</h2>
      {check.isPending || check.isFetching ? <Loading message="Verifying admin permissions…"/> : check.isError ? <><ErrorNotice>{errorMessage(check.error)}</ErrorNotice><Button className="secondary" onClick={() => void check.refetch()}>Retry</Button></> : <p className="text-emerald-300">Verified by backend: {check.data?.role}</p>}
      <p className="text-sm text-slate-400">Administrative management modules are outside the scope of Phase 2.2.</p>
    </section>
  </div>;
}

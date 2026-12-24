import { Wallet, Banknote, ChartNoAxesColumn, TrendingUp, CircleCheck } from 'lucide-react';
import { useSession } from '../features/auth/auth.hooks';
import { formatPaise } from '../lib/format';

export default function DashboardPage() {
  const { session } = useSession();
  if (!session) return null;
  const { user, portfolio: p } = session;
  const metrics = [
    { label: 'Available cash', value: p.availableBalance, icon: Wallet, highlight: true },
    { label: 'Starting capital', value: p.initialBalance, icon: Banknote },
    { label: 'Invested amount', value: p.investedAmount, icon: ChartNoAxesColumn },
    { label: 'Realized P&L', value: p.realizedPnL, icon: TrendingUp },
  ];
  return <div className="space-y-8">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="page-title">Welcome, {user.name.split(' ')[0]}</h1><p className="mt-2 text-slate-400">Your virtual trading portfolio at a glance.</p></div><span className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300"><CircleCheck size={16}/> Account active</span></div>
    <section aria-label="Portfolio balances" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, highlight }) => <article className={'panel ' + (highlight ? 'border-emerald-500/40 bg-emerald-950/25' : '')} key={label}>
        <div className="flex items-center justify-between gap-2 text-sm text-slate-400">{label}<Icon size={20} className={highlight ? 'text-emerald-400' : 'text-slate-500'}/></div>
        <p className={'mt-5 break-words text-2xl font-semibold tracking-tight tabular-nums ' + (highlight ? 'text-emerald-300' : value < 0 ? 'text-red-300' : 'text-white')}>{formatPaise(value)}</p>
      </article>)}
    </section>
    <section className="panel"><h2 className="text-lg font-semibold text-white">Portfolio allocation</h2><p className="mt-1 text-sm text-slate-400">Available cash and invested amount from your backend account.</p>
      {p.availableBalance >= 0 && p.investedAmount >= 0 && p.availableBalance + p.investedAmount > 0 ? <>
        <div className="mt-7 flex h-3 overflow-hidden rounded-full bg-slate-800" aria-label="Cash and invested amount">
          <div className="bg-emerald-400" style={{width: (100 * p.availableBalance / (p.availableBalance + p.investedAmount)) + '%'}}/><div className="bg-indigo-400 flex-1"/>
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-sm text-slate-300"><span className="flex items-center gap-2"><span className="size-2 rounded bg-emerald-400"/>Cash {formatPaise(p.availableBalance)}</span><span className="flex items-center gap-2"><span className="size-2 rounded bg-indigo-400"/>Invested {formatPaise(p.investedAmount)}</span></div>
      </> : <p className="mt-4 text-sm text-slate-400">Allocation unavailable for these balances.</p>}
    </section>
    <section className="panel"><h2 className="text-lg font-semibold text-white">Market workspace</h2><p className="mt-2 text-sm text-slate-400">Live NSE/BSE market data, watchlists and simulated order placement will be added in later phases. No live prices or orders are available in this phase.</p></section>
  </div>;
}

import { ShieldCheck, Wallet, ArrowUpRight, CandlestickChart } from 'lucide-react';
import { type ReactNode } from 'react';
import { Brand } from './ui';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="min-h-screen lg:grid lg:grid-cols-[1.05fr_0.95fr]">
    <section className="relative hidden flex-col justify-between overflow-hidden border-r border-slate-800 p-14 lg:flex xl:p-20 auth-hero">
      <Brand/>
      <div className="relative z-10 max-w-xl">
        <div className="mb-7 flex w-fit items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300"><span className="size-2 rounded-full bg-emerald-400"/> NSE & BSE • Paper trading</div>
        <h1 className="text-5xl font-semibold leading-[1.13] tracking-[-.04em] text-white xl:text-6xl">Practice with precision.<br/><span className="text-emerald-400">Trade without real risk.</span></h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-slate-400">Build your trading skills using a virtual portfolio, without depositing real money.</p>
        <div className="mt-12 max-w-sm rounded-2xl border border-slate-700/80 bg-slate-950/60 p-6 shadow-2xl">
          <div className="flex items-center justify-between text-sm text-slate-400"><span className="flex items-center gap-2"><Wallet size={18}/> Starting capital</span><ArrowUpRight size={19} className="text-emerald-400"/></div>
          <p className="mt-3 text-4xl font-semibold tracking-tight text-white tabular-nums">₹1,00,000</p>
          <div className="mt-5 flex items-center gap-2 border-t border-slate-800 pt-4 text-xs text-slate-400"><ShieldCheck size={16} className="text-emerald-400"/> Virtual funds only • No real orders</div>
        </div>
      </div>
      <div className="flex gap-2 text-xs text-slate-500"><CandlestickChart size={15}/> Built for the Indian equity market</div>
    </section>
    <section className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-12">
      <div className="mb-10 w-full max-w-md lg:hidden"><Brand/></div>
      <div className="w-full max-w-md">{children}</div>
      <p className="mt-10 text-center text-xs text-slate-500">TradePilot AI · Simulation only</p>
    </section>
  </main>;
}

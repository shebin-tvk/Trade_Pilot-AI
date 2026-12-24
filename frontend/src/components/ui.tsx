import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { AlertCircle, ArrowUpRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Brand() {
  return <Link to="/" className="inline-flex items-center gap-3 text-white no-underline" aria-label="TradePilot AI home">
    <span className="grid size-10 place-items-center rounded-xl bg-emerald-400 text-slate-950"><ArrowUpRight size={25} strokeWidth={3}/></span>
    <span className="text-lg font-semibold tracking-tight">TradePilot <span className="text-emerald-400">AI</span></span>
  </Link>;
}
export function Button({ children, busy, ...props }: ComponentProps<'button'> & { busy?: boolean }) {
  return <button {...props} disabled={busy || props.disabled} className={'button ' + (props.className ?? '')}>
    {busy && <LoaderCircle size={17} className="animate-spin"/>}{children}
  </button>;
}
export function Field({ label, error, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const password = props.type === 'password';
  return <div className="space-y-2">
    <label htmlFor={id} className="text-sm font-medium text-slate-200">{label}</label>
    <div className="relative">
      <input {...props} id={id} type={password && show ? 'text' : props.type}
        aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined}
        className={'field ' + (password ? 'pr-12 ' : '') + (error ? 'border-red-400' : '')}/>
      {password && <button type="button" onClick={() => setShow(v => !v)}
        aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
        {show ? <EyeOff size={19}/> : <Eye size={19}/>}
      </button>}
    </div>
    {error && <p id={id + '-error'} className="text-xs text-red-300">{error}</p>}
  </div>;
}
export function ErrorNotice({ children }: { children: ReactNode }) {
  return <div role="alert" className="flex gap-2 rounded-lg border border-red-400/25 bg-red-500/10 p-3 text-sm text-red-200"><AlertCircle size={18} className="shrink-0"/><span>{children}</span></div>;
}
export function FullScreen({ children }: { children: ReactNode }) {
  return <main className="grid min-h-screen place-items-center p-6"><div className="w-full max-w-sm space-y-6"><Brand/>{children}</div></main>;
}
export function Loading({ message = 'Restoring your secure session…' }: { message?: string }) {
  return <div role="status" className="flex items-center gap-3 text-slate-300"><LoaderCircle className="animate-spin text-emerald-400" size={20}/>{message}</div>;
}

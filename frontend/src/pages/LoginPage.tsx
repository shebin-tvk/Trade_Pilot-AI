import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, ErrorNotice, Field } from '../components/ui';
import { useLogin } from '../features/auth/auth.hooks';
import { loginSchema } from '../features/auth/auth.schemas';
import { useValidatedForm } from '../features/auth/useValidatedForm';
import { errorMessage } from '../lib/errors';

export default function LoginPage() {
  const form = useValidatedForm(loginSchema, { email: '', password: '' });
  const mutation = useLogin();
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const input = form.validate();
    if (!input || mutation.isPending) return;
    try { await mutation.mutateAsync(input); }
    catch (e) { setError(errorMessage(e)); }
    finally { mutation.reset(); }
  }
  return <AuthLayout>
    <h2 className="text-3xl font-semibold tracking-tight text-white">Welcome back</h2>
    <p className="mt-2 text-slate-400">Sign in to your paper trading workspace.</p>
    <form noValidate onSubmit={submit} className="mt-9 space-y-5">
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <Field label="Email address" type="email" autoComplete="email" placeholder="you@example.com" {...form.field('email')}/>
      <Field label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" {...form.field('password')}/>
      <Button type="submit" busy={mutation.isPending} className="w-full">Sign in <ArrowRight size={18}/></Button>
    </form>
    <p className="mt-7 text-center text-sm text-slate-400">New to TradePilot? <Link to="/register" className="text-emerald-400 hover:underline">Create an account</Link></p>
  </AuthLayout>;
}

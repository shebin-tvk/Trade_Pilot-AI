import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, ErrorNotice, Field } from '../components/ui';
import { useRegister } from '../features/auth/auth.hooks';
import { registerSchema } from '../features/auth/auth.schemas';
import { useValidatedForm } from '../features/auth/useValidatedForm';
import { errorMessage } from '../lib/errors';

export default function RegisterPage() {
  const form = useValidatedForm(registerSchema, { name: '', email: '', password: '', confirmPassword: '' });
  const mutation = useRegister();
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
    <h2 className="text-3xl font-semibold tracking-tight text-white">Create your account</h2>
    <p className="mt-2 text-slate-400">Start with ₹1,00,000 in virtual funds.</p>
    <form noValidate onSubmit={submit} className="mt-7 space-y-4">
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <Field label="Full name" autoComplete="name" placeholder="Your name" {...form.field('name')}/>
      <Field label="Email address" type="email" autoComplete="email" placeholder="you@example.com" {...form.field('email')}/>
      <Field label="Password" type="password" autoComplete="new-password" {...form.field('password')}/>
      <p className="text-xs leading-relaxed text-slate-400">8–72 characters, with uppercase, lowercase, number and special character; maximum 72 UTF-8 bytes.</p>
      <Field label="Confirm password" type="password" autoComplete="new-password" {...form.field('confirmPassword')}/>
      <Button type="submit" busy={mutation.isPending} className="w-full">Create account <ArrowRight size={18}/></Button>
    </form>
    <p className="mt-6 text-center text-sm text-slate-400">Already registered? <Link to="/login" className="text-emerald-400 hover:underline">Sign in</Link></p>
  </AuthLayout>;
}

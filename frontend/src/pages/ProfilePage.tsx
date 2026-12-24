import { useState, type FormEvent } from 'react';
import { useSession, useUpdateProfile, useChangePassword } from '../features/auth/auth.hooks';
import { profileSchema, changePasswordSchema, type User } from '../features/auth/auth.schemas';
import { useValidatedForm } from '../features/auth/useValidatedForm';
import { Button, ErrorNotice, Field } from '../components/ui';
import { errorMessage } from '../lib/errors';

function ProfileForm({ user }: { user: User }) {
  const form = useValidatedForm(profileSchema, { name: user.name });
  const mutation = useUpdateProfile();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setNotice('');
    const value = form.validate();
    if (!value || mutation.isPending) return;
    try { await mutation.mutateAsync(value); setNotice('Profile updated.'); }
    catch (e) { setError(errorMessage(e)); } finally { mutation.reset(); }
  }
  return <form noValidate onSubmit={submit} className="panel space-y-5">
    <h2 className="text-lg font-semibold text-white">Profile details</h2>
    {error && <ErrorNotice>{error}</ErrorNotice>}
    {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
    <Field label="Full name" autoComplete="name" {...form.field('name')}/>
    <Field label="Email address" value={user.email} disabled/>
    <Field label="Role" value={user.role} disabled/>
    <Button type="submit" busy={mutation.isPending}>Save profile</Button>
  </form>;
}
function PasswordForm() {
  const form = useValidatedForm(changePasswordSchema, { currentPassword: '', newPassword: '', confirmPassword: '' });
  const mutation = useChangePassword();
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const value = form.validate();
    if (!value || mutation.isPending) return;
    try { await mutation.mutateAsync(value); form.reset(); }
    catch (e) { setError(errorMessage(e)); } finally { mutation.reset(); }
  }
  return <form noValidate onSubmit={submit} className="panel space-y-5">
    <h2 className="text-lg font-semibold text-white">Change password</h2>
    <p className="text-sm text-slate-400">All sessions will be revoked. Sign in again with your new password.</p>
    {error && <ErrorNotice>{error}</ErrorNotice>}
    <Field label="Current password" type="password" autoComplete="current-password" {...form.field('currentPassword')}/>
    <Field label="New password" type="password" autoComplete="new-password" {...form.field('newPassword')}/>
    <Field label="Confirm new password" type="password" autoComplete="new-password" {...form.field('confirmPassword')}/>
    <Button type="submit" busy={mutation.isPending}>Change password</Button>
  </form>;
}
export default function ProfilePage() {
  const { session } = useSession();
  if (!session) return null;
  return <div className="space-y-7"><div><h1 className="page-title">My account</h1><p className="mt-2 text-slate-400">Manage your personal information and account security.</p></div>
    <div className="grid gap-5 lg:grid-cols-2"><ProfileForm key={session.user._id} user={session.user}/><PasswordForm/></div>
  </div>;
}

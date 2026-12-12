import { useState, type FormEvent } from 'react';
import { authService } from '../../services/authService';

export function AccountSecurityPage() {
  const [pending, setPending] = useState(false);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get('currentPassword') ?? '');
    const newPassword = String(form.get('newPassword') ?? '');
    if (newPassword !== form.get('confirmPassword')) {
      setError('The new passwords do not match.');
      return;
    }
    setError('');
    setPending(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setChanged(true);
    } catch (cause) {
      setError((cause as { message?: string })?.message || 'Could not change your password. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return <section className="gem-wrap my-8 max-w-xl rounded-xl border border-slate-200 bg-white p-6">
    <h1 className="text-2xl font-bold">Change password</h1>
    {changed ? <>
      <p role="status" className="my-4">Password changed. Sign in again with your new password.</p>
      <a href="/login" className="easy-btn easy-btn-primary">Sign in</a>
    </> : <form className="mt-5 grid gap-4" onSubmit={submit}>
      <label className="grid gap-1">Current password
        <input className="rounded border p-2" type="password" name="currentPassword" autoComplete="current-password" required maxLength={128} />
      </label>
      <label className="grid gap-1">New password (at least 12 characters)
        <input className="rounded border p-2" type="password" name="newPassword" autoComplete="new-password" required minLength={12} maxLength={128} />
      </label>
      <label className="grid gap-1">Confirm new password
        <input className="rounded border p-2" type="password" name="confirmPassword" autoComplete="new-password" required minLength={12} maxLength={128} />
      </label>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button className="easy-btn easy-btn-primary justify-self-start" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Change password'}</button>
    </form>}
  </section>;
}

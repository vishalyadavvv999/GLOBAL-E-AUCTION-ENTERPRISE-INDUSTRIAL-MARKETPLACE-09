import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath } from '../../utils/rbac';
import { useMarketLanguage } from '../../usability/language';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useMarketLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const requested = (location.state as { from?: string } | null)?.from;
  const from = typeof requested === 'string' && /^\/(?!\/)/.test(requested) && !requested.includes('\\') ? requested : undefined;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(''); setLoading(true);
    try {
      const user = await login({ email: email.trim(), password });
      navigate(from || getDashboardPath(user.role), { replace: true });
    } catch (failure) {
      setError((failure as { message?: string }).message || t('Check your email and password, then try again.', 'ईमेल और पासवर्ड जाँचकर फिर कोशिश करें।'));
    } finally { setLoading(false); }
  }

  return <div className="gem-wrap"><section className="mx-auto my-8 max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <h1 className="mb-4 text-2xl font-bold">{t('Log in', 'लॉग इन')}</h1>
    <form className="easy-form" onSubmit={submit}>
      <label>{t('Email address', 'ईमेल पता')}<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label>{t('Password', 'पासवर्ड')}<input type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
      <label className="easy-check"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />{t('Show password', 'पासवर्ड दिखाएँ')}</label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      <button type="submit" className="easy-btn easy-btn-primary" disabled={loading}>{loading ? t('Logging in…', 'लॉग इन हो रहा है…') : t('Log in', 'लॉग इन')}</button>
    </form>
    <p className="mt-4 text-slate-700">{t('New here?', 'पहली बार आए हैं?')} <Link className="font-bold text-blue-800 underline"
      to={from === '/post-ad' ? '/register?role=seller' : '/register'} state={from ? { from } : undefined}>{t('Create a free account', 'मुफ़्त खाता बनाएँ')}</Link></p>
  </section></div>;
}

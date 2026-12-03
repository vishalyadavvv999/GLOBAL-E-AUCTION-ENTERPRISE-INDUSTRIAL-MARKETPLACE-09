import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { DemoBanner } from '../../components/common/DemoBanner';

export const LoginPage: React.FC = () => {
  const { login, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('buyer@globaleauctions.in');
  const [password, setPassword] = useState('Demo@2026');
  const [role, setRole] = useState<UserRole>('buyer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login({ email, password, role });
      navigate(from || `/dashboard/${loggedUser.role}`, { replace: true });
    } catch (err) {
      setError(
        (err as { message?: string }).message || 'Invalid email or password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoRole: UserRole) => {
    setError('');
    setLoading(true);
    try {
      const loggedUser = await switchDemoRole(demoRole);
      navigate(from || `/dashboard/${loggedUser.role}`, { replace: true });
    } catch (err) {
      setError(
        (err as { message?: string }).message || 'Unable to sign in with the evaluation account.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <DemoBanner className="mb-8 rounded-md" />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Login Form */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <span className="inline-block rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
              100% Free Marketplace Access
            </span>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#0F172A]">
              Sign In to GLOBAL E-AUCTION
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Access your free Industrial Buy &amp; Sell Marketplace account or Official E-Auctions portal.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Portal Role
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(['buyer', 'seller', 'admin'] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setRole(r);
                        setEmail(`${r}@globaleauctions.in`);
                      }}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                        role === r
                          ? 'border-[#0F172A] bg-[#0F172A] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New buyer or industrial seller?{' '}
              <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
                Register Free Account (₹0)
              </Link>
            </p>
          </div>

          {/* Instant Portal Access */}
          <div className="rounded-lg border border-slate-200 bg-[#0F172A] p-6 text-white sm:p-8 lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Quick Evaluation Portals</span>
            </div>
            <h2 className="mt-2 font-display text-lg font-bold">
              One-Click Role Workspace Access
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Test Buyer inquiries, Free Ad posting in Seller Portal, or Admin Catalogue Reader &amp; Contact settings.
            </p>

            <div className="mt-6 space-y-3">
              {[
                {
                  role: 'buyer' as UserRole,
                  title: 'Buyer Portal',
                  org: 'Apex Auto Forgings Ltd. (Pune)',
                  email: 'buyer@globaleauctions.in',
                },
                {
                  role: 'seller' as UserRole,
                  title: 'Seller Portal (Post Free Ads)',
                  org: 'Bharat Precision Components Pvt. Ltd.',
                  email: 'seller@globaleauctions.in',
                },
                {
                  role: 'admin' as UserRole,
                  title: 'Admin Operations & Catalogue Reader',
                  org: 'GLOBAL E-AUCTION PRIVATE LIMITED',
                  email: 'admin@globaleauctions.in',
                },
              ].map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemo(item.role)}
                  className="flex w-full items-center justify-between rounded-md border border-slate-700 bg-[#1E293B] p-4 text-left transition-colors hover:border-[#2563EB] hover:bg-slate-800 disabled:opacity-60"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-300">{item.org}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {item.email}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-blue-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Building2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { DemoBanner } from '../../components/common/DemoBanner';
import { BrandLogo } from '../../components/common/BrandLogo';
import { canAccessDashboardPath, getDashboardPath } from '../../utils/rbac';

const ROLE_EMAIL_MAP: Record<UserRole, string> = {
  buyer: 'buyer@globaleauctions.in',
  seller: 'seller@globaleauctions.in',
  both: 'both@globaleauctions.in',
  admin: 'admin@globaleauctions.in',
  manager: 'manager@globaleauctions.in',
  catalogue_manager: 'catalogue@globaleauctions.in',
  auction_manager: 'auction@globaleauctions.in',
  accounts_manager: 'accounts@globaleauctions.in',
  support_staff: 'support@globaleauctions.in',
};

export const LoginPage: React.FC = () => {
  const { login, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('buyer@globaleauctions.in');
  const [password, setPassword] = useState('Global@2026');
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
      const targetPath =
        from && canAccessDashboardPath(loggedUser.role, from)
          ? from
          : getDashboardPath(loggedUser.role);
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError((err as { message?: string }).message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoRole: UserRole) => {
    setError('');
    setLoading(true);
    try {
      const loggedUser = await switchDemoRole(demoRole);
      const targetPath =
        from && canAccessDashboardPath(loggedUser.role, from)
          ? from
          : getDashboardPath(loggedUser.role);
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(
        (err as { message?: string }).message || 'Unable to sign in with the evaluation account.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F6F9] py-10 sm:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <DemoBanner className="mb-6 rounded-xl" />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Login Form */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
              <BrandLogo variant="light" showTagline />
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verified Enterprise Access</span>
              </span>
            </div>

            <h1 className="font-display text-2xl font-extrabold text-[#0F233C]">
              Sign In to GLOBAL E-MARKETPLACE
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Access your B2B Buyer Procurement Portal, Seller Ad Desk, or Official E-Auction Workspace.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Portal Role
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { id: 'buyer', label: 'Buyer' },
                      { id: 'seller', label: 'Seller' },
                      { id: 'both', label: 'Buyer + Seller' },
                      { id: 'admin', label: 'Super Admin' },
                    ] as { id: UserRole; label: string }[]
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRole(r.id);
                        setEmail(ROLE_EMAIL_MAP[r.id]);
                      }}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        role === r.id
                          ? 'border-[#0F233C] bg-[#0F233C] text-white'
                          : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#0F172A] hover:bg-white hover:border-[#1E4FD6]/40'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                  {(
                    [
                      { id: 'manager', label: 'Manager' },
                      { id: 'catalogue_manager', label: 'Catalogue Mgr' },
                      { id: 'auction_manager', label: 'Auction Mgr' },
                      { id: 'accounts_manager', label: 'Accounts Mgr' },
                      { id: 'support_staff', label: 'Support Staff' },
                    ] as { id: UserRole; label: string }[]
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRole(r.id);
                        setEmail(ROLE_EMAIL_MAP[r.id]);
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        role === r.id
                          ? 'border-[#1E4FD6] bg-[#1E4FD6] text-white'
                          : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#1E4FD6]/50 hover:text-[#0F233C]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#0F233C]"
                >
                  Corporate Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#0F233C]"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E4FD6] text-sm font-semibold text-white transition-colors hover:bg-[#183FA8] disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : 'Sign In to Workspace'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
              <span>New industrial buyer or seller?</span>
              <Link to="/register" className="font-semibold text-[#1E4FD6] hover:underline">
                Create Free Business Account →
              </Link>
            </div>
          </div>

          {/* Instant Portal Access */}
          <div className="rounded-xl border border-[#0B1B30] bg-[#0F233C] p-6 text-white shadow-xs sm:p-7 lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#60A5FA]">
              <ShieldCheck className="h-4 w-4" />
              <span>Role-Isolated Workspaces</span>
            </div>
            <h2 className="mt-2 font-display text-lg font-bold text-white">
              Quick Evaluation Portal Access
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Sign directly into any verified industrial role to review buyer procurement, orders, e-auctions, and governance workflows.
            </p>

            <div className="mt-5 space-y-2.5">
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
                  role: 'both' as UserRole,
                  title: 'Buyer + Seller Portal (Dual Trade)',
                  org: 'Deccan Alloy & Engineering Traders Pvt. Ltd.',
                  email: 'both@globaleauctions.in',
                },
                {
                  role: 'admin' as UserRole,
                  title: 'Super Admin Console & Ecosystem Hub',
                  org: 'GLOBAL E-AUCTION PRIVATE LIMITED',
                  email: 'admin@globaleauctions.in',
                },
              ].map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemo(item.role)}
                  className="flex w-full items-center justify-between rounded-lg border border-white/15 bg-[#152D4B] p-3.5 text-left transition-colors hover:border-[#60A5FA] hover:bg-[#1B3A61] disabled:opacity-60"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-300">
                      <Building2 className="h-3 w-3 shrink-0 text-[#60A5FA]" />
                      <span className="truncate">{item.org}</span>
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {item.email}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                </button>
              ))}

              <div className="pt-2">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Departmental Staff Consoles
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { role: 'manager' as UserRole, label: 'Operations Manager' },
                    { role: 'catalogue_manager' as UserRole, label: 'Catalogue Manager' },
                    { role: 'auction_manager' as UserRole, label: 'Auction Manager' },
                    { role: 'accounts_manager' as UserRole, label: 'Accounts Manager' },
                    { role: 'support_staff' as UserRole, label: 'Support Staff' },
                  ].map((staff) => (
                    <button
                      key={staff.role}
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickDemo(staff.role)}
                      className="rounded-lg border border-white/15 bg-[#152D4B]/80 px-3 py-2 text-left text-xs font-semibold text-white transition-colors hover:border-[#60A5FA] hover:bg-[#1B3A61] disabled:opacity-60"
                    >
                      {staff.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

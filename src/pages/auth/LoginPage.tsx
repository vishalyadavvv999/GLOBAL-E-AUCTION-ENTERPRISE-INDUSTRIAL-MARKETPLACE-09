import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../components/common/BrandLogo';
import { canAccessDashboardPath, getDashboardPath } from '../../utils/rbac';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      const loggedUser = await login({ email, password });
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

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F6F9] py-10 sm:py-12">
      <div className="mx-auto max-w-xl px-4 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 gap-6">
          {/* Login Form */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8">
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

        </div>
      </div>
    </div>
  );
};

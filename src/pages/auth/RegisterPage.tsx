import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DemoBanner } from '../../components/common/DemoBanner';
import { BrandLogo } from '../../components/common/BrandLogo';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: 'buyer' as 'buyer' | 'seller' | 'both',
    name: '',
    email: '',
    phone: '',
    companyName: '',
    businessType: '',
    gstin: '',
    pan: '',
    city: '',
    state: 'Maharashtra',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Authorized contact name is required.';
    if (!form.companyName.trim()) errs.companyName = 'Business / firm name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Valid email address required.';
    }
    if (!/^[+\d\s-]{10,16}$/.test(form.phone.trim())) {
      errs.phone = 'Valid 10+ digit phone number required.';
    }
    if (
      form.gstin.trim() &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(form.gstin.trim())
    ) {
      errs.gstin = 'GSTIN must be 15 valid characters if entered (e.g. 27AABCA4412M1Z5).';
    }
    if (
      form.pan.trim() &&
      !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(form.pan.trim())
    ) {
      errs.pan = 'PAN must be 10 valid characters if entered (e.g. AABCA4412M).';
    }
    if (!form.city.trim()) errs.city = 'City is required.';
    if (form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }
    if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      const created = await register({
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        companyName: form.companyName.trim(),
        businessType:
          form.businessType.trim() ||
          (form.role === 'both'
            ? 'Integrated Industrial Buyer & Seller'
            : form.role === 'seller'
            ? 'Industrial Machinery & Scrap Supplier'
            : 'Industrial Raw Material & Machinery Buyer'),
        gstin: form.gstin.trim().toUpperCase(),
        pan: form.pan.trim().toUpperCase(),
        city: form.city.trim(),
        state: form.state,
        password: form.password,
      });
      navigate(`/dashboard/${created.role}`);
    } catch (err) {
      setServerError(
        (err as { message?: string }).message || 'Unable to complete registration. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <DemoBanner className="mb-6 rounded-lg" />

        <div className="rounded-lg border border-[#E5EAF0] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <BrandLogo variant="light" showTagline />
            <span className="inline-flex items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>100% Free Registration · Zero Listing Fees</span>
            </span>
          </div>

          <h1 className="font-display text-2xl font-extrabold text-[#10243A]">
            Join GLOBAL E-MARKETPLACE — Free Buyer &amp; Seller Registration
          </h1>
          <p className="mt-1.5 text-sm text-[#667085]">
            Create your free business profile to post machinery &amp; scrap ads, upload photos, and connect with industrial counterparties across India.
          </p>

          {(Object.keys(errors).length > 0 || serverError) && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                {serverError || 'Please resolve the highlighted validation fields below.'}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Account Type
              </label>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { id: 'buyer', label: 'Buyer (Find Scrap & Machines)' },
                  { id: 'seller', label: 'Seller (Post Free Ads)' },
                  { id: 'both', label: 'Buyer + Seller (Dual Trade)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setForm({ ...form, role: opt.id as 'buyer' | 'seller' | 'both' })
                    }
                    className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      form.role === opt.id
                        ? 'border-[#10243A] bg-[#10243A] text-white'
                        : 'border-[#E5EAF0] bg-[#F5F7FA] text-[#172B43] hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Contact Person Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Company / Business Name *
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.companyName && (
                  <p className="mt-1 text-xs text-red-600">{errors.companyName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Business Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98200 12345"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  GSTIN (Optional for Free Ads, Required for E-Auctions)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                  placeholder="27AABCA4412M1Z5"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm uppercase text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.gstin && (
                  <p className="mt-1 text-xs text-red-600">{errors.gstin}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  PAN Number (Optional)
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={form.pan}
                  onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })}
                  placeholder="AABCA4412M"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm uppercase text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.pan && <p className="mt-1 text-xs text-red-600">{errors.pan}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  City *
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  State
                </label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                >
                  {[
                    'Maharashtra',
                    'Gujarat',
                    'Karnataka',
                    'Tamil Nadu',
                    'Telangana',
                    'Haryana',
                    'Delhi NCR',
                    'West Bengal',
                    'Odisha',
                    'Jharkhand',
                    'Rajasthan',
                    'Uttar Pradesh',
                    'Punjab',
                  ].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#172B43]">
                  Business Type (Optional)
                </label>
                <input
                  type="text"
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                  placeholder="e.g. Scrap Trader, CNC Dealer, Foundry, OEM Plant"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Password (Min 6 chars) *
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2457C5] text-sm font-semibold text-white transition-colors hover:bg-[#1D46A3] disabled:opacity-60"
            >
              <span>{loading ? 'Creating Free Account...' : 'Create Free Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#667085]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#2457C5] hover:underline">
              Sign In Here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

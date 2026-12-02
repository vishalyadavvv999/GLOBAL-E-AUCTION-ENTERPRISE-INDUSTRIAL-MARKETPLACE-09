import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DemoBanner } from '../../components/common/DemoBanner';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: 'buyer' as 'buyer' | 'seller',
    name: '',
    email: '',
    phone: '',
    companyName: '',
    gstin: '',
    pan: '',
    city: '',
    state: 'Maharashtra',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Authorized signatory name is required.';
    if (!form.companyName.trim()) errs.companyName = 'Registered legal entity name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Valid corporate email required.';
    }
    if (!/^[+\d\s-]{10,16}$/.test(form.phone.trim())) {
      errs.phone = 'Valid 10+ digit phone required.';
    }
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(form.gstin.trim())) {
      errs.gstin = 'Enter valid 15-character GSTIN (e.g. 27AABCA4412M1Z5).';
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(form.pan.trim())) {
      errs.pan = 'Enter valid 10-character PAN (e.g. AABCA4412M).';
    }
    if (!form.city.trim()) errs.city = 'City is required.';
    if (form.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        gstin: form.gstin.trim(),
        pan: form.pan.trim(),
        city: form.city.trim(),
        state: form.state,
        password: form.password,
      });
      navigate(`/dashboard/${created.role}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <DemoBanner className="mb-6 rounded-md" />

        <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            Corporate Buyer &amp; Seller Registration
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Submit GSTIN and PAN credentials to create a demonstration corporate account.
          </p>

          {Object.keys(errors).length > 0 && (
            <div className="mt-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Please resolve the highlighted validation fields below.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Account Type
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                {[
                  { id: 'buyer', label: 'Buyer / Recycler / Foundry' },
                  { id: 'seller', label: 'Seller / OEM / Institution' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setForm({ ...form, role: opt.id as 'buyer' | 'seller' })
                    }
                    className={`rounded-md border px-4 py-2.5 text-xs font-semibold transition-colors ${
                      form.role === opt.id
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Authorized Person Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Company / Firm Legal Name *
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                {errors.companyName && (
                  <p className="mt-1 text-xs text-red-600">{errors.companyName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Corporate Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Mobile / Contact Number *
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98200 12345"
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  GSTIN (15 Characters) *
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                  placeholder="27AABCA4412M1Z5"
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm uppercase focus:border-[#2563EB] focus:outline-none"
                />
                {errors.gstin && (
                  <p className="mt-1 text-xs text-red-600">{errors.gstin}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  PAN Number (10 Characters) *
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={form.pan}
                  onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })}
                  placeholder="AABCA4412M"
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm uppercase focus:border-[#2563EB] focus:outline-none"
                />
                {errors.pan && <p className="mt-1 text-xs text-red-600">{errors.pan}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  City *
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  State
                </label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none"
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
                  ].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Password (Min 8 chars) *
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              <span>{loading ? 'Creating Account...' : 'Complete Registration'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
              Sign In Here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

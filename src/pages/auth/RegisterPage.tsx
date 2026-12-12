import { useMarketLanguage } from '../../usability/language';
import React, { useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useMarketLanguage();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [params] = useSearchParams();

  const [form, setForm] = useState({
    role: (params.get('role') === 'seller' ? 'seller' : 'buyer') as 'buyer' | 'seller' | 'both',
    name: '',
    email: '',
    phone: '',
    companyName: '',
    businessType: '',
    gstin: '',
    pan: '',
    city: '',
    state: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = t('Enter your name.', 'अपना नाम लिखें।');
    if (!form.companyName.trim()) errs.companyName = t('Enter your business name.', 'अपने व्यवसाय का नाम लिखें।');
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
    if (!form.city.trim()) errs.city = t('Enter your city.', 'अपना शहर लिखें।');
    if (!form.state) errs.state = t('Choose your state.', 'अपना राज्य चुनें।');
    if (form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }
    if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    return errs;
  };

  const submitting = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    setServerError('');
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    submitting.current = true;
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
      navigate(from === '/post-ad' ? '/post-ad' : `/dashboard/${created.role}`, { replace: true });
    } catch (err) {
      setServerError(
        (err as { message?: string }).message || 'Unable to complete registration. Please retry.'
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">


        <div className="rounded-lg border border-[#E5EAF0] bg-white p-6 shadow-sm sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-[#10243A]">
            {t('Create a free account', 'मुफ़्त खाता बनाएँ')}
          </h1>
          <p className="mt-1.5 text-sm text-[#667085]">
            {t('Register to buy or sell industrial material.', 'औद्योगिक सामग्री खरीदने या बेचने के लिए खाता बनाएँ।')}
          </p>

          {(Object.keys(errors).length > 0 || serverError) && (
            <div role="alert" className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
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
                  { id: 'buyer', label: t('Buy material', 'सामग्री खरीदें') },
                  { id: 'seller', label: t('Sell material', 'सामग्री बेचें') },
                  { id: 'both', label: t('Buy and sell', 'खरीदें और बेचें') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={form.role === opt.id}
                    onClick={() =>
                      setForm({ ...form, role: opt.id as 'buyer' | 'seller' | 'both' })
                    }
                    className={`min-h-11 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${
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
                <label htmlFor="register-name" className="block text-sm font-semibold text-[#172B43]">{t('Your name', 'आपका नाम')}</label>
                <input
                  type="text"
                  id="register-name" autoComplete="name" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="register-companyName" className="block text-sm font-semibold text-[#172B43]">{t('Business name', 'व्यवसाय का नाम')}</label>
                <input
                  type="text"
                  id="register-companyName" autoComplete="organization" value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.companyName && (
                  <p className="mt-1 text-xs text-red-600">{errors.companyName}</p>
                )}
              </div>

              <div>
                <label htmlFor="register-email" className="block text-sm font-semibold text-[#172B43]">{t('Email address', 'ईमेल पता')}</label>
                <input
                  type="email"
                  id="register-email" autoComplete="email" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="register-phone" className="block text-sm font-semibold text-[#172B43]">{t('Phone number', 'फ़ोन नंबर')}</label>
                <input
                  type="tel"
                  id="register-phone" autoComplete="tel" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98200 12345"
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                )}
              </div>





              <div>
                <label htmlFor="register-city" className="block text-sm font-semibold text-[#172B43]">{t('City', 'शहर')}</label>
                <input
                  type="text"
                  id="register-city" autoComplete="address-level2" value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
              </div>

              <div>
                <label htmlFor="register-state" className="block text-sm font-semibold text-[#172B43]">{t('State', 'राज्य')}</label>
                <select
                  id="register-state" autoComplete="address-level1" value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                >
                  <option value="">{t('Choose your state', 'राज्य चुनें')}</option>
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
                {errors.state && <p className="mt-1 text-sm text-red-700">{errors.state}</p>}
              </div>



              <details className="sm:col-span-2">
                <summary className="easy-btn">{t('More business details (optional)', 'व्यवसाय की अधिक जानकारी (वैकल्पिक)')}</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm uppercase text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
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
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm uppercase text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.pan && <p className="mt-1 text-xs text-red-600">{errors.pan}</p>}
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
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
              </div>
                </div>
              </details>
              <div>
                <label htmlFor="register-password" className="block text-sm font-semibold text-[#172B43]">{t('Password', 'पासवर्ड')}</label>
                <input
                  type="password"
                  id="register-password" autoComplete="new-password" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="register-confirmPassword" className="block text-sm font-semibold text-[#172B43]">{t('Confirm password', 'पासवर्ड दोबारा लिखें')}</label>
                <input
                  type="password"
                  id="register-confirmPassword" autoComplete="new-password" value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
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
              <span>{loading ? t('Creating account…', 'खाता बनाया जा रहा है…') : t('Create account', 'खाता बनाएँ')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#667085]">
            Already registered?{' '}
            <Link to="/login" state={from === '/post-ad' ? { from } : undefined} className="font-semibold text-[#2457C5] hover:underline">
              Sign In Here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { userService } from '../../services/userService';

export const ContactPage: React.FC = () => {
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    subject: 'Seller Asset Liquidation Inquiry',
    message: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Full name is required.';
    if (!form.company.trim()) errs.company = 'Company name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Enter a valid corporate email address.';
    }
    if (!/^[+\d\s-]{8,16}$/.test(form.phone.trim())) {
      errs.phone = 'Enter a valid phone number.';
    }
    if (form.message.trim().length < 15) {
      errs.message = 'Please provide at least 15 characters describing your inquiry.';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    await userService.submitContactInquiry(form);
    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div className="bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Contact GLOBAL E-AUCTION
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Connect with our auction operations, buyer KYC verification, or plant valuation
            team.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Contact Details */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Enterprise Auction Operations Desk
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Dedicated support for corporate asset sellers, inspection scheduling, and
                EMD virtual account reconciliation.
              </p>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <p className="font-semibold text-[#0F172A]">Corporate Headquarters</p>
                    <p className="text-slate-600">
                      Bandra Kurla Complex, Mumbai 400051, Maharashtra, India
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <p className="font-semibold text-[#0F172A]">Bidder &amp; Seller Helpline</p>
                    <p className="font-mono text-slate-600 tabular-nums">
                      +91 22 4890 7700 / +91 98200 11400
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <p className="font-semibold text-[#0F172A]">Official Email</p>
                    <p className="text-slate-600">
                      desk@globaleauctions.in · kyc@globaleauctions.in
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <p className="font-semibold text-[#0F172A]">Operating Hours</p>
                    <p className="text-slate-600">
                      Monday – Saturday, 09:30 AM to 06:30 PM IST
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
              {submitted ? (
                <div className="py-10 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="mt-4 font-display text-xl font-bold text-[#0F172A]">
                    Inquiry Recorded (Demo)
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                    Thank you, {form.name}. Your inquiry for{' '}
                    <span className="font-medium text-[#0F172A]">{form.company}</span> has
                    been logged in our demonstration queue.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setForm({
                        name: '',
                        company: '',
                        email: '',
                        phone: '',
                        subject: 'Seller Asset Liquidation Inquiry',
                        message: '',
                      });
                    }}
                    className="mt-6 rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    Send a Business Inquiry
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Company / Organization *
                      </label>
                      <input
                        type="text"
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                      {errors.company && (
                        <p className="mt-1 text-xs text-red-600">{errors.company}</p>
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
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 98200 00000"
                        className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Inquiry Category
                    </label>
                    <select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                    >
                      <option>Seller Asset Liquidation Inquiry</option>
                      <option>Buyer KYC &amp; Registration Assistance</option>
                      <option>Site Inspection Gate Pass Request</option>
                      <option>Bank / SARFAESI / NCLT Mandate</option>
                      <option>EMD &amp; Settlement Support</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Message &amp; Asset Details *
                    </label>
                    <textarea
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Specify lot code, machinery type, estimated tonnage, or location..."
                      className="mt-1.5 w-full rounded-md border border-slate-300 p-3 text-sm focus:border-[#2563EB] focus:outline-none"
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs text-red-600">{errors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 items-center justify-center rounded-md bg-[#2563EB] px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Submit Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

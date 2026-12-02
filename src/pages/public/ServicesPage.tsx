import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardCheck,
  Factory,
  Gavel,
  Landmark,
  Recycle,
  Scale,
} from 'lucide-react';

export const ServicesPage: React.FC = () => {
  const services = [
    {
      icon: <Gavel className="h-6 w-6 text-[#2563EB]" />,
      title: '01. Forward & Reverse e-Auctions',
      desc: 'Configurable English forward auctions, Yankee bidding, sealed-tender cum e-auction, and dynamic time-extension windows to maximize asset realization.',
      deliverables: [
        'Automated H1/H2 bid ranking & anti-sniping extensions',
        'Custom minimum increment & reserve price rules',
        'Instant Sale Intimation Letter generation',
      ],
    },
    {
      icon: <Recycle className="h-6 w-6 text-[#2563EB]" />,
      title: '02. Industrial Scrap Contract Management',
      desc: 'Turnkey disposal of ferrous, non-ferrous, copper, aluminium, stainless steel, plastic, and CPCB-regulated e-waste arising.',
      deliverables: [
        'Monthly & annual rate-contract auction frameworks',
        'On-site weighment & gate-pass dispatch reconciliation',
        'CPCB/SPCB passbook & Form-6 compliance checks',
      ],
    },
    {
      icon: <Factory className="h-6 w-6 text-[#2563EB]" />,
      title: '03. Plant & Machinery Valuation',
      desc: 'On-ground mechanical and electrical engineers prepare itemized asset registers, HSN classifications, and fair market reserve estimates.',
      deliverables: [
        'Line-by-line asset photography & spec cataloguing',
        'Coordinated buyer inspection windows at plant sites',
        'Dismantling & crane-rigging terms advisory',
      ],
    },
    {
      icon: <Landmark className="h-6 w-6 text-[#2563EB]" />,
      title: '04. Bank, SARFAESI & NCLT Liquidation',
      desc: 'Compliant public e-auction execution for commercial banks, ARCs, and Insolvency Resolution Professionals.',
      deliverables: [
        'Statutory notice alignment & borrower-neutral audit logs',
        'Dedicated virtual escrow EMD collection & refunds',
        'Composite & parcel-wise real estate + machinery bidding',
      ],
    },
    {
      icon: <ClipboardCheck className="h-6 w-6 text-[#2563EB]" />,
      title: '05. Surplus & Obsolete MRO Disposal',
      desc: 'Convert slow-moving bearings, valves, prime coil offcuts, and unused OEM spares into working capital across verified buyers.',
      deliverables: [
        'SKU manifest normalization & lot bundling',
        'Targeted outreach to relevant industrial sub-sectors',
        'Zero-leakage inventory clearance reporting',
      ],
    },
    {
      icon: <Scale className="h-6 w-6 text-[#2563EB]" />,
      title: '06. Post-Auction Compliance & Settlement',
      desc: 'End-to-end documentation tracking EMD adjustments, GST/TCS tax breakdowns, security deposits, and lifting completion.',
      deliverables: [
        'Automated GST & TCS proforma invoice schedules',
        'EMD forfeiture & refund workflow automation',
        'Downloadable MIS & realization reports',
      ],
    },
  ];

  return (
    <div className="bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-medium text-[#2563EB]">
            Enterprise Services · globaleauctions.in
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Managed Industrial Auction &amp; Liquidation Services
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            End-to-end technical cataloguing, buyer mobilization, live e-bidding, and
            post-sale settlement for industrial corporations and financial institutions.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((srv) => (
            <div
              key={srv.title}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6"
            >
              <div>
                <div>{srv.icon}</div>
                <h2 className="mt-4 font-display text-lg font-bold text-[#0F172A]">
                  {srv.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{srv.desc}</p>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                  {srv.deliverables.map((d) => (
                    <li key={d}>• {d}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-lg bg-[#0F172A] p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold">
              Planning a Plant Closure or Annual Scrap Disposal?
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Schedule an engineering assessment with our asset liquidation desk.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-md bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <span>Request Consultation</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center rounded-md border border-slate-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              Seller Onboarding
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

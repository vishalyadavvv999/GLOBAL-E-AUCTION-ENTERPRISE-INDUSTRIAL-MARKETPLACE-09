import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { HERO_PLANT_IMAGE } from '../../data/mockAuctions';

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-[#F5F7FA] py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Intro Header */}
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2457C5]">
              <span>About GLOBAL E-AUCTION · globaleauctions.in</span>
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#10243A] sm:text-4xl">
              Institutional Infrastructure for Industrial Asset Liquidation
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#667085]">
              GLOBAL E-AUCTION provides a compliant, transparent digital marketplace where
              manufacturing enterprises, public sector undertakings, and financial
              institutions liquidate surplus machinery, ferrous &amp; non-ferrous scrap,
              and stressed industrial collateral to verified corporate buyers.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 rounded-lg bg-[#2457C5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D46A3]"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center rounded-lg border border-[#E5EAF0] bg-white px-5 py-2.5 text-sm font-semibold text-[#172B43] transition-colors hover:bg-[#F5F7FA]"
              >
                Partner With Us
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5EAF0] bg-white shadow-sm lg:col-span-6">
            <img
              src={HERO_PLANT_IMAGE}
              alt="Industrial manufacturing plant facility"
              referrerPolicy="no-referrer"
              className="h-72 w-full object-cover lg:h-full"
            />
          </div>
        </div>

        {/* Core Pillars */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: <ShieldCheck className="h-5 w-5 text-[#2457C5]" />,
              title: 'Audit-Ready Governance',
              desc: 'Every auction generates timestamped bid logs, IP audit trails, GST/TCS breakups, and standardized EMD reconciliation.',
            },
            {
              icon: <Building2 className="h-5 w-5 text-[#2457C5]" />,
              title: 'Verified B2B Counterparties',
              desc: 'Mandatory GSTIN, PAN, and CPCB/SPCB authorization checks ensure only qualified industrial recyclers and factories bid.',
            },
            {
              icon: <Globe2 className="h-5 w-5 text-[#2457C5]" />,
              title: 'Pan-India Hub Coverage',
              desc: 'Dedicated field inspection coordination across Maharashtra, Gujarat, Tamil Nadu, Karnataka, Odisha, and NCR.',
            },
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-xl border border-[#E5EAF0] bg-white p-6 shadow-sm"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAF0] bg-[#F5F7FA]">
                {pillar.icon}
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-[#10243A]">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#667085]">{pillar.desc}</p>
            </div>
          ))}
        </div>

        {/* Sectors Served */}
        <div className="mt-14 rounded-xl border border-[#E5EAF0] bg-white p-8 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#10243A]">
            Sectors &amp; Institutional Mandates
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              'Automotive & Precision Engineering OEMs',
              'Power Transmission & Substation Utilities',
              'Steel Mills, Foundries & Non-Ferrous Smelters',
              'SARFAESI & NCLT Insolvency Resolution Professionals',
              'Pharmaceutical & Chemical Process Plants',
              'Logistics, Warehousing & Heavy Mining Fleets',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-sm text-[#172B43]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2457C5]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

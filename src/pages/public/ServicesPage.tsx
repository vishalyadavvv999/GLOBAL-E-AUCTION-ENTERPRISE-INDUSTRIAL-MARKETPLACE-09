import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import { OFFICIAL_AUCTION_SERVICES } from '../../data/categories';
import { AdminContactCard } from '../../components/common/AdminContactCard';

export const ServicesPage: React.FC = () => {
  return (
    <div className="bg-[#F5F7FA] py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5EAF0] pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2457C5]">
              <span>GLOBAL E-AUCTION PRIVATE LIMITED · globaleauctions.in</span>
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#10243A]">
              Enterprise E-Auction, E-SCM &amp; E-Procurement Services
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#667085]">
              Complete suite of regulated e-Auction, e-SCM, bank disposal, and catalogue solutions alongside our 100% Free Buy &amp; Sell Industrial Marketplace.
            </p>
          </div>
          <a
            href="https://www.globaleauctions.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-4 py-2 text-xs font-semibold text-[#172B43] transition-colors hover:bg-[#F5F7FA] whitespace-nowrap"
          >
            <span>Visit globaleauctions.in</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#2457C5]" />
          </a>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {OFFICIAL_AUCTION_SERVICES.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col justify-between rounded-xl border border-[#E5EAF0] bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#2457C5]">
                  {srv.code}
                </span>
                <h2 className="mt-2 font-display text-lg font-bold text-[#10243A]">
                  {srv.title}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#667085]">{srv.subtitle}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#667085]">
                  {srv.description}
                </p>
                <ul className="mt-4 space-y-2 border-t border-[#E5EAF0] pt-4 text-xs text-[#172B43]">
                  {srv.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2457C5]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={srv.targetRoute}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457C5] hover:underline"
              >
                <span>{srv.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl bg-[#10243A] p-8 text-white shadow-sm lg:col-span-7">
            <div>
              <h2 className="font-display text-2xl font-bold">
                Two Complementary Ways to Trade Industrial Assets
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-[#17324F] p-4">
                  <p className="text-xs font-bold text-emerald-400">
                    100% FREE LAUNCH PHASE
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-white">
                    Direct Buy &amp; Sell Marketplace
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Zero listing fees, zero subscriptions, zero commissions. Post product photos
                    and connect directly with buyers across India.
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#17324F] p-4">
                  <p className="text-xs font-bold text-[#F29D38]">
                    MANAGED AUCTION MANDATES
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-white">
                    Official GLOBAL E-AUCTION
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Regulated FA / RA / Rank auctions, SARFAESI bank lots, and published
                    catalogues governed by auction-specific EMD and STC.
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/post-ad"
                className="inline-flex items-center gap-2 rounded-lg bg-[#2457C5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D46A3]"
              >
                <span>Post Free Marketplace Ad</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/auctions"
                className="inline-flex items-center rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Official E-Auctions Hub
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <AdminContactCard
              variant="compact"
              sourcePage="Services Page"
              heading="Request Enterprise E-Auction Proposal"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

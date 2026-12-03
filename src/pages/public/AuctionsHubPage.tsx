import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Gavel,
  ShieldCheck,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { OFFICIAL_AUCTION_SERVICES } from '../../data/categories';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { AdminContactCard } from '../../components/common/AdminContactCard';

export const AuctionsHubPage: React.FC = () => {
  const { auctions } = useMarketplace();
  const [filterStatus, setFilterStatus] = useState<'all' | 'upcoming' | 'live' | 'completed'>(
    'all'
  );

  const visibleAuctions = useMemo(
    () =>
      auctions.filter((a) => {
        if (a.status === 'pending_approval') return false;
        if (filterStatus !== 'all' && a.status !== filterStatus) return false;
        return true;
      }),
    [auctions, filterStatus]
  );

  const catalogueLinkedLots = useMemo(
    () => auctions.filter((a) => Boolean(a.catalogueFileUrl) && a.status !== 'pending_approval'),
    [auctions]
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Enterprise Banner */}
        <div className="rounded-lg bg-[#0F172A] p-8 text-white">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-300">
                <Gavel className="h-4 w-4" />
                <span>GLOBAL E-AUCTION PRIVATE LIMITED · Official Portal</span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Official E-Auctions, Materials Catalogues &amp; Enterprise Solutions
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Regulated Forward (FA), Reverse (RA), Rank Auctions, E-SCM, E-Procurement,
                Industrial Scrap, Machinery, Surplus &amp; Bank/SARFAESI Disposals. Official
                auctions operate separately from the 100% Free Buy &amp; Sell Marketplace and are
                governed by auction-specific registration, EMD, and Special Terms &amp; Conditions (STC).
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href="https://www.globaleauctions.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-slate-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <span>globaleauctions.in</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 rounded-md bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <span>Free Buy &amp; Sell Marketplace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Official Materials & Uploaded Catalogues */}
        <section className="mt-10">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                Official E-Auction Materials &amp; Scheduled Lots
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Includes admin-approved lots parsed from official DOC, DOCX, XLS, XLSX, and PDF auction catalogues. Zero fabricated live auction data.
              </p>
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1">
              {[
                { id: 'all', label: 'All Official Lots' },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'live', label: 'Live' },
                { id: 'completed', label: 'Completed' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterStatus(t.id as typeof filterStatus)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                    filterStatus === t.id
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {catalogueLinkedLots.length > 0 && (
            <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                  <FileSpreadsheet className="h-4 w-4 text-[#2563EB]" />
                  <span>
                    Published Official Catalogue Files ({catalogueLinkedLots.length} lots from uploaded catalogues)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Array.from(
                    new Map<string, { url: string; name: string }>(
                      catalogueLinkedLots.map((l) => [
                        l.catalogueFileUrl!,
                        { url: l.catalogueFileUrl!, name: l.catalogueFileName || 'Catalogue' },
                      ])
                    ).values()
                  ).map((doc) => (
                    <a
                      key={doc.url}
                      href={doc.url}
                      className="inline-flex items-center gap-1.5 rounded border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{doc.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {visibleAuctions.length === 0 ? (
            <div className="mt-6 rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
              No auction lots currently match the selected filter. Check Upcoming Schedules or browse the Free Buy &amp; Sell Marketplace.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleAuctions.map((lot) => (
                <AuctionCard key={lot.id} lot={lot} />
              ))}
            </div>
          )}
        </section>

        {/* All 11 Official Global E-Auction Capabilities */}
        <section className="mt-14">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              Official Platform Modules &amp; EMD / STC Framework
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Complete suite of enterprise e-Auction, e-SCM, and liquidation workflows offered by GLOBAL E-AUCTION PRIVATE LIMITED.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {OFFICIAL_AUCTION_SERVICES.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5"
              >
                <div>
                  <span className="font-mono text-[11px] font-semibold text-[#2563EB]">
                    {svc.code}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                    {svc.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{svc.subtitle}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{svc.description}</p>
                  <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-700">
                    {svc.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>
                <Link
                  to={svc.targetRoute}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <span>{svc.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* EMD & STC Governance + Direct Admin Contact Desk */}
        <section className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex items-center gap-2 text-[#2563EB]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Official Auction EMD &amp; Special Terms &amp; Conditions (STC)
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
              <li>
                • <strong>Separate Governance:</strong> Normal Buy &amp; Sell listings are 100%
                free without commissions. Official E-Auctions require lot-specific auction
                registration, KYC clearance, and Pre-Bid Earnest Money Deposit (EMD).
              </li>
              <li>
                • <strong>Pre-Bid EMD &amp; Refunds:</strong> Unsuccessful bidders receive automatic
                EMD release per the client/bank schedule; successful H1 bidders have EMD adjusted
                against the Security Deposit / Sale Value.
              </li>
              <li>
                • <strong>Special Terms &amp; Conditions (STC):</strong> Statutory GST, TCS under
                Section 206C(1), lifting timelines, and gate-pass rules apply as published in each
                downloadable auction catalogue.
              </li>
            </ul>
          </div>

          <div className="lg:col-span-5">
            <AdminContactCard
              variant="compact"
              sourcePage="Official Auctions Hub"
              heading="Official Auction & Catalogue Desk"
            />
          </div>
        </section>
      </div>
    </div>
  );
};

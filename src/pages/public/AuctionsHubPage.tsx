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
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'upcoming' | 'live' | 'closing_soon' | 'completed'
  >('all');

  const visibleAuctions = useMemo(
    () =>
      auctions.filter((a) => {
        if (a.status === 'pending_approval') return false;
        if (filterStatus === 'closing_soon') {
          const msLeft = new Date(a.closingDate).getTime() - Date.now();
          return (a.status === 'live' || a.status === 'upcoming') && msLeft > 0 && msLeft <= 72 * 3600 * 1000;
        }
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
    <div className="min-h-screen bg-[#F5F7FA] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Official Navy Auction Header Banner */}
        <div className="rounded-xl bg-[#10243A] p-8 text-white shadow-sm">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F29D38]">
                <Gavel className="h-4 w-4" />
                <span>GLOBAL E-AUCTION PRIVATE LIMITED · Official Portal</span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                Official E-Auctions, Materials Catalogues &amp; Enterprise Solutions
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#C8D3E0]">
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
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              >
                <span>globaleauctions.in</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#F29D38]" />
              </a>
              <Link
                to="/sell-through-global"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              >
                <span>Sell Through Global</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#F29D38]" />
              </Link>
              <Link
                to="/logistics-inspection"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              >
                <span>Inspection &amp; Logistics</span>
              </Link>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 rounded-lg bg-[#2457C5] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8]"
              >
                <span>Free Buy &amp; Sell Marketplace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Official Materials & Uploaded Catalogues */}
        <section className="mt-10">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5EAF0] pb-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#172B43]">
                Official E-Auction Materials &amp; Scheduled Lots
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                Includes admin-approved lots parsed from official DOC, DOCX, XLS, XLSX, and PDF auction catalogues.
              </p>
            </div>

            <div className="flex flex-wrap gap-1 rounded-xl border border-[#E5EAF0] bg-white p-1">
              {[
                { id: 'all', label: 'All Official Lots' },
                { id: 'upcoming', label: 'Upcoming Auctions' },
                { id: 'live', label: 'Live Auctions' },
                { id: 'closing_soon', label: 'Closing Soon' },
                { id: 'completed', label: 'Closed Auctions' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterStatus(t.id as typeof filterStatus)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    filterStatus === t.id
                      ? 'bg-[#10243A] text-white'
                      : 'text-[#667085] hover:text-[#172B43]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {catalogueLinkedLots.length > 0 && (
            <div className="mt-6 rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#172B43]">
                  <FileSpreadsheet className="h-4 w-4 text-[#2457C5]" />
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2457C5]/30 bg-[#2457C5]/10 px-3 py-1.5 text-xs font-semibold text-[#2457C5] hover:bg-[#2457C5] hover:text-white transition-colors"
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
            <div className="mt-6 rounded-xl border border-[#E5EAF0] bg-white p-10 text-center text-sm text-[#667085]">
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

        {/* Official Global E-Auction Capabilities */}
        <details className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
          <summary className="easy-btn">Auction rules and help</summary>
        <section className="mt-14">
          <div className="border-b border-[#E5EAF0] pb-4">
            <h2 className="font-display text-2xl font-bold text-[#172B43]">
              Official Platform Modules &amp; EMD / STC Framework
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              Enterprise e-Auction, e-SCM, and liquidation workflows offered by GLOBAL E-AUCTION PRIVATE LIMITED.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {OFFICIAL_AUCTION_SERVICES.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-col justify-between rounded-xl border border-[#E5EAF0] bg-white p-6"
              >
                <div>
                  <span className="font-mono text-[11px] font-bold text-[#F29D38]">
                    {svc.code}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-[#172B43]">
                    {svc.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-[#667085]">{svc.subtitle}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#667085]">{svc.description}</p>
                  <ul className="mt-3.5 space-y-1.5 border-t border-[#E5EAF0] pt-3 text-xs text-[#172B43]">
                    {svc.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>
                <Link
                  to={svc.targetRoute}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline"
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
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6 lg:col-span-7">
            <div className="flex items-center gap-2 text-[#10243A]">
              <ShieldCheck className="h-5 w-5 text-[#2457C5]" />
              <h2 className="font-display text-lg font-bold text-[#172B43]">
                Official Auction EMD &amp; Special Terms &amp; Conditions (STC)
              </h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#667085]">
              <li>
                • <strong className="text-[#172B43]">Separate Governance:</strong> Normal Buy &amp; Sell listings are 100%
                free without commissions. Official E-Auctions require lot-specific auction
                registration, KYC clearance, and Pre-Bid Earnest Money Deposit (EMD).
              </li>
              <li>
                • <strong className="text-[#172B43]">Pre-Bid EMD &amp; Refunds:</strong> Unsuccessful bidders receive automatic
                EMD release per the client/bank schedule; successful H1 bidders have EMD adjusted
                against the Security Deposit / Sale Value.
              </li>
              <li>
                • <strong className="text-[#172B43]">Special Terms &amp; Conditions (STC):</strong> Statutory GST, TCS under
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
        </details>
      </div>
    </div>
  );
};

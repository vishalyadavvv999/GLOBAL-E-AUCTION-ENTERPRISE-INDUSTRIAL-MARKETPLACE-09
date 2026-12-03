import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Search } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { DemoBanner } from '../../components/common/DemoBanner';

export const LiveAuctionsPage: React.FC = () => {
  const { auctions } = useMarketplace();
  const [query, setQuery] = useState('');

  const liveLots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auctions
      .filter((a) => a.status === 'live')
      .filter((a) =>
        q
          ? `${a.title} ${a.auctionCode} ${a.categoryName} ${a.location}`
              .toLowerCase()
              .includes(q)
          : true
      )
      .sort((a, b) => new Date(a.closingDate).getTime() - new Date(b.closingDate).getTime());
  }, [auctions, query]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-[#2563EB]">
              Official Global E-Auction Floor · {liveLots.length} Active Events
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
              Live Official e-Auctions
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Real admin-authorized auction events accepting bids from EMD-registered buyers. No fake live auctions are simulated.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter live lots..."
                className="w-52 text-sm text-[#0F172A] focus:outline-none"
              />
            </div>
            <Link
              to="/upcoming-auctions"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
            >
              <span>Upcoming Catalogues</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <DemoBanner className="my-6 rounded-md" />

        {liveLots.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Calendar className="mx-auto h-10 w-10 text-[#2563EB]" />
            <h2 className="mt-4 font-display text-xl font-bold text-[#0F172A]">
              No Live Auction Sessions Active Right Now
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
              GLOBAL E-AUCTION PRIVATE LIMITED displays strictly real, admin-scheduled auction sessions (no simulated live bidding data). Browse upcoming catalogues or trade directly on the 100% Free Buy &amp; Sell Marketplace.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/upcoming-auctions"
                className="rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
              >
                View Upcoming Auctions
              </Link>
              <Link
                to="/marketplace"
                className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Browse Free Buy &amp; Sell Ads
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {liveLots.map((lot) => (
              <AuctionCard key={lot.id} lot={lot} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

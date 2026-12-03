import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Download, Search, ArrowRight } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { DemoBanner } from '../../components/common/DemoBanner';

export const UpcomingAuctionsPage: React.FC = () => {
  const { auctions } = useMarketplace();
  const [query, setQuery] = useState('');

  const upcomingLots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auctions
      .filter((a) => a.status === 'upcoming')
      .filter((a) =>
        q
          ? `${a.title} ${a.auctionCode} ${a.categoryName} ${a.location} ${a.lotNumber || ''}`
              .toLowerCase()
              .includes(q)
          : true
      )
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [auctions, query]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
              <Calendar className="h-3.5 w-3.5" />
              <span>Official Scheduled Auctions &amp; Approved Catalogues</span>
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
              Upcoming Industrial E-Auctions
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Download original auction catalogues, schedule yard inspections, and complete EMD registration before bidding opens.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search upcoming lots..."
                className="w-52 text-sm text-[#0F172A] focus:outline-none"
              />
            </div>
            <Link
              to="/auctions"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] whitespace-nowrap"
            >
              <span>Official Auctions Hub</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <DemoBanner className="my-6 rounded-md" />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {upcomingLots.map((lot) => (
            <div key={lot.id} className="flex flex-col">
              <AuctionCard lot={lot} />
              {lot.catalogueFileUrl && (
                <a
                  href={lot.catalogueFileUrl}
                  className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    Download Original Catalogue ({lot.catalogueFileName || 'Document'})
                  </span>
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

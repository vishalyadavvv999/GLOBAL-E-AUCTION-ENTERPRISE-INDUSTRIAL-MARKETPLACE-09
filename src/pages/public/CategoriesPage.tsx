import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';

export const CategoriesPage: React.FC = () => {
  const { categories, listings, auctions } = useMarketplace();

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            16 Industrial Buy &amp; Sell Categories
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Browse all 16 specialized industrial scrap, non-ferrous metal, machinery, electrical, and factory equipment verticals — 100% free direct trading with zero listing fees.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const activeAds = listings.filter(
              (l) => l.status === 'active' && l.categorySlug === cat.slug
            ).length;
            const officialLots = auctions.filter(
              (a) => a.categorySlug === cat.slug && a.status !== 'pending_approval'
            ).length;

            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500">HSN {cat.hsnChapter}</span>
                    <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                      {activeAds} {activeAds === 1 ? 'Ad' : 'Ads'}
                      {officialLots > 0 ? ` · ${officialLots} Auction` : ''}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-base font-bold text-[#0F172A]">
                    {cat.name}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {cat.shortDesc}
                  </p>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-[11px] font-medium text-slate-500">Key Materials:</p>
                    <p className="mt-1 text-xs text-slate-700">
                      {cat.featuredSubcategories.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <Link
                    to={`/marketplace?category=${cat.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>Browse {cat.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';

export const CategoriesPage: React.FC = () => {
  const { categories, auctions } = useMarketplace();

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Industrial Auction Categories
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Browse all 19 specialized B2B industrial asset verticals—from ferrous and
            non-ferrous scrap to precision CNC machinery, electrical switchgear, and
            SARFAESI bank liquidation lots.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const sampleMatches = auctions.filter(
              (a) => a.categorySlug === cat.slug && a.status !== 'pending_approval'
            ).length;

            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500">
                      HSN {cat.hsnChapter}
                    </span>
                    <span className="font-mono font-medium text-[#2563EB] tabular-nums">
                      {sampleMatches > 0
                        ? `${sampleMatches} Sample Lot${sampleMatches > 1 ? 's' : ''}`
                        : `${cat.lotCount} Sector Lots`}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
                    {cat.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {cat.shortDesc}
                  </p>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-xs font-medium text-slate-500">
                      Key Asset Types:
                    </p>
                    <p className="mt-1 text-xs text-slate-700">
                      {cat.featuredSubcategories.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <Link
                    to={`/marketplace?category=${cat.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>Browse {cat.name}</span>
                    <ArrowRight className="h-4 w-4" />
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

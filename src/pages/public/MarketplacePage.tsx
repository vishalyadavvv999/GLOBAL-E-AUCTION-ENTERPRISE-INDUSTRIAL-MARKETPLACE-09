import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { FilterSidebar } from '../../components/marketplace/FilterSidebar';
import { Pagination } from '../../components/common/Pagination';
import { DemoBanner } from '../../components/common/DemoBanner';

const PAGE_SIZE = 9;

export const MarketplacePage: React.FC = () => {
  const { auctions, categories, searchQuery, setSearchQuery } = useMarketplace();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'all'
  );
  const [selectedStatus, setSelectedStatus] = useState(
    searchParams.get('status') || 'all'
  );
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [sortBy, setSortBy] = useState<'closing_soon' | 'highest_bid' | 'lowest_start' | 'most_bids'>('closing_soon');
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    const cat = searchParams.get('category');
    const q = searchParams.get('q');
    const st = searchParams.get('status');
    setSelectedCategory(cat || 'all');
    setSearchQuery(q || '');
    setSelectedStatus(st || 'all');
    setCurrentPage(1);
  }, [searchParams, setSearchQuery]);

  const locations = useMemo(() => {
    const set = new Set(
      auctions.map((a) => {
        const parts = a.location.split(',');
        return parts[parts.length - 1]?.trim() || a.location;
      })
    );
    return Array.from(set).sort();
  }, [auctions]);

  const filteredLots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = auctions.filter((lot) => {
      if (lot.status === 'pending_approval') return false;
      if (selectedCategory !== 'all' && lot.categorySlug !== selectedCategory) return false;
      if (selectedStatus !== 'all' && lot.status !== selectedStatus) return false;
      if (selectedLocation !== 'all' && !lot.location.includes(selectedLocation)) return false;
      if (q) {
        const hay = `${lot.id} ${lot.title} ${lot.auctionCode} ${lot.categoryName} ${lot.location} ${lot.sellerName} ${lot.hsnCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'highest_bid') return b.currentBid - a.currentBid;
      if (sortBy === 'lowest_start') return a.startingPrice - b.startingPrice;
      if (sortBy === 'most_bids') return b.totalBids - a.totalBids;
      return new Date(a.closingDate).getTime() - new Date(b.closingDate).getTime();
    });
  }, [auctions, searchQuery, selectedCategory, selectedStatus, selectedLocation, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredLots.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedLots = filteredLots.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleReset = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedStatus('all');
    setSelectedLocation('all');
    setCurrentPage(1);
    setSearchParams({});
  };

  const activeCategoryName =
    categories.find((c) => c.slug === selectedCategory)?.name || 'All Industrial Categories';

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Industrial Auction Marketplace
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Showing <span className="font-semibold text-[#0F172A]">{filteredLots.length}</span>{' '}
            sample auction lots in {activeCategoryName}.
          </p>
        </div>

        <DemoBanner className="mb-6 rounded-md" />

        {/* Search & Sort Toolbar */}
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2.5 px-2">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by lot title, auction code, HSN, city, or seller..."
              className="h-9 w-full text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-slate-100 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
            <button
              type="button"
              onClick={() => setMobileFilterOpen((p) => !p)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
            </button>

            <label htmlFor="sort-select" className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Sort by:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="closing_soon">Closing Soon</option>
              <option value="highest_bid">Highest Bid</option>
              <option value="lowest_start">Lowest Reserve Price</option>
              <option value="most_bids">Most Active Bids</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Desktop Sidebar */}
          <div className="hidden lg:col-span-3 lg:block">
            <FilterSidebar
              categories={categories}
              selectedCategory={selectedCategory}
              onCategoryChange={(slug) => {
                setSelectedCategory(slug);
                setCurrentPage(1);
              }}
              selectedStatus={selectedStatus}
              onStatusChange={(st) => {
                setSelectedStatus(st);
                setCurrentPage(1);
              }}
              selectedLocation={selectedLocation}
              onLocationChange={(loc) => {
                setSelectedLocation(loc);
                setCurrentPage(1);
              }}
              locations={locations}
              onReset={handleReset}
            />
          </div>

          {/* Mobile Filter Panel */}
          {mobileFilterOpen && (
            <div className="lg:hidden">
              <FilterSidebar
                categories={categories}
                selectedCategory={selectedCategory}
                onCategoryChange={(slug) => {
                  setSelectedCategory(slug);
                  setCurrentPage(1);
                }}
                selectedStatus={selectedStatus}
                onStatusChange={(st) => {
                  setSelectedStatus(st);
                  setCurrentPage(1);
                }}
                selectedLocation={selectedLocation}
                onLocationChange={(loc) => {
                  setSelectedLocation(loc);
                  setCurrentPage(1);
                }}
                locations={locations}
                onReset={handleReset}
              />
            </div>
          )}

          {/* Lot Grid */}
          <div className="lg:col-span-9">
            {pagedLots.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
                <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                  No matching auction lots found
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Adjust your category, location, or keyword filters to explore other
                  industrial assets.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-5 inline-flex items-center rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {pagedLots.map((lot) => (
                    <AuctionCard key={lot.id} lot={lot} />
                  ))}
                </div>
                <div className="mt-8">
                  <Pagination
                    currentPage={safePage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

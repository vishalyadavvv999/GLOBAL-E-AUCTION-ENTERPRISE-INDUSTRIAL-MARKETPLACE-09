import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, PlusCircle, Scale, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES } from '../../data/categories';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { Pagination } from '../../components/common/Pagination';
import { DemoBanner } from '../../components/common/DemoBanner';
import { ListingCondition, ListingType } from '../../types';

const PAGE_SIZE = 12;

export const MarketplacePage: React.FC = () => {
  const { listings, categories, compareIds, searchQuery, setSearchQuery } = useMarketplace();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'all'
  );
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') || 'all');
  const [selectedType, setSelectedType] = useState<'all' | ListingType>('all');
  const [selectedCondition, setSelectedCondition] = useState<'all' | ListingCondition>('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'price_asc' | 'price_desc' | 'most_viewed'>(
    'latest'
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedCity(searchParams.get('city') || 'all');
    setSearchQuery(searchParams.get('q') || '');
    setCurrentPage(1);
  }, [searchParams, setSearchQuery]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>(INDUSTRIAL_HUB_CITIES.map((c) => c.city));
    listings.forEach((l) => {
      if (l.city) set.add(l.city);
    });
    return Array.from(set).sort();
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cap = maxPrice ? Number(maxPrice) : 0;

    const list = listings.filter((item) => {
      if (item.status !== 'active') return false;
      if (selectedCategory !== 'all' && item.categorySlug !== selectedCategory) return false;
      if (
        selectedCity !== 'all' &&
        !item.city.toLowerCase().includes(selectedCity.toLowerCase()) &&
        !item.location.toLowerCase().includes(selectedCity.toLowerCase())
      ) {
        return false;
      }
      if (selectedType !== 'all' && item.listingType !== selectedType) return false;
      if (selectedCondition !== 'all' && item.condition !== selectedCondition) return false;
      if (cap > 0 && item.price > cap) return false;
      if (q) {
        const hay = `${item.listingCode} ${item.title} ${item.categoryName} ${item.city} ${item.state} ${item.sellerCompany} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'most_viewed') return (b.views || 0) - (a.views || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    listings,
    searchQuery,
    selectedCategory,
    selectedCity,
    selectedType,
    selectedCondition,
    maxPrice,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredListings.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedListings = filteredListings.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleReset = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedCity('all');
    setSelectedType('all');
    setSelectedCondition('all');
    setMaxPrice('');
    setCurrentPage(1);
    setSearchParams({});
  };

  const activeCategoryName =
    categories.find((c) => c.slug === selectedCategory)?.name || 'All 16 Categories';

  const filterPanel = (
    <aside className="space-y-5 rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="font-display text-sm font-bold text-[#0F172A]">Filters</h2>
        <button
          type="button"
          onClick={handleReset}
          className="text-xs font-semibold text-[#2563EB] hover:underline"
        >
          Reset
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">
          Location / City
        </label>
        <div className="relative mt-1.5">
          <MapPin className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <select
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-2.5 text-xs font-medium text-[#0F172A]"
          >
            <option value="all">All India Locations</option>
            {cityOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Listing Type</label>
        <select
          value={selectedType}
          onChange={(e) => {
            setSelectedType(e.target.value as typeof selectedType);
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#0F172A]"
        >
          <option value="all">All Asset Types</option>
          <option value="scrap">Industrial Scrap</option>
          <option value="machinery">Machinery</option>
          <option value="equipment">Industrial &amp; Factory Equipment</option>
          <option value="surplus">Surplus Materials</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">Condition</label>
        <select
          value={selectedCondition}
          onChange={(e) => {
            setSelectedCondition(e.target.value as typeof selectedCondition);
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#0F172A]"
        >
          <option value="all">Any Condition</option>
          <option value="New / Unused">New / Unused</option>
          <option value="Used Operational">Used Operational</option>
          <option value="Refurbished">Refurbished</option>
          <option value="Industrial Scrap / Arising">Industrial Scrap / Arising</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">
          Max Price Budget (₹)
        </label>
        <input
          type="number"
          min={0}
          step={10000}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="e.g. 1000000"
          className="mt-1.5 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs text-[#0F172A]"
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-slate-700">
          Industrial Categories (16)
        </p>
        <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setCurrentPage(1);
            }}
            className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs ${
              selectedCategory === 'all'
                ? 'bg-[#0F172A] font-semibold text-white'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setCurrentPage(1);
              }}
              className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs ${
                selectedCategory === cat.slug
                  ? 'bg-[#2563EB] font-semibold text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
              Free Industrial Buy &amp; Sell Marketplace
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Showing <span className="font-semibold text-[#0F172A]">{filteredListings.length}</span>{' '}
              active products in {activeCategoryName}
              {selectedCity !== 'all' ? ` · ${selectedCity}` : ''}.
            </p>
          </div>
          <Link
            to="/post-ad"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Post Free Product Ad</span>
          </Link>
        </div>

        <DemoBanner className="mb-6 rounded-md" />

        {/* Search & Sort Bar */}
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
              placeholder="Search machinery, scrap, city, company name, or listing code..."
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

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((p) => !p)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
            </button>

            <label htmlFor="mkt-sort" className="text-xs font-medium text-slate-500">
              Sort:
            </label>
            <select
              id="mkt-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="latest">Latest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="most_viewed">Most Viewed</option>
            </select>

            <Link
              to="/compare"
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                compareIds.length > 0
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-300 bg-white text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>Compare ({compareIds.length})</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="hidden lg:col-span-3 lg:block">{filterPanel}</div>
          {mobileFiltersOpen && <div className="lg:hidden">{filterPanel}</div>}

          <div className="lg:col-span-9">
            {pagedListings.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
                <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                  No matching industrial listings found
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Try widening your city, category, or budget filter.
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
                  {pagedListings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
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

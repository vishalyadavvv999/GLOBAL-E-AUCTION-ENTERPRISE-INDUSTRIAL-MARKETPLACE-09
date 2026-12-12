import { useMarketLanguage } from '../../usability/language';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  MapPin,
  Scale,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES, PRIMARY_CATEGORY_GROUPS } from '../../data/categories';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { Pagination } from '../../components/common/Pagination';
import { ListingCondition, ListingType } from '../../types';

const PAGE_SIZE = 12;

export const MarketplacePage: React.FC = () => {
  const {
    listings,
    listingsLoading,
    listingsError,
    refreshListings,
    categories,
    compareIds,
    activeAdCampaigns,
    trackAdCampaignEvent,
    searchQuery,
    setSearchQuery,
    recentSearches,
    savedSearches,
    recordSearch,
    toggleSavedSearch,
    monetizationSettings,
  } = useMarketplace();
  const { t } = useMarketLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'all'
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState(
    searchParams.get('subcategory') || 'all'
  );
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') || 'all');
  const initialType = searchParams.get('type');
  const [selectedType, setSelectedType] = useState<'all' | ListingType>(
    initialType === 'scrap' ||
      initialType === 'machinery' ||
      initialType === 'equipment' ||
      initialType === 'surplus'
      ? initialType
      : 'all'
  );
  const [selectedCondition, setSelectedCondition] = useState<'all' | ListingCondition>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minQuantity, setMinQuantity] = useState('');
  const [stockOnly, setStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'latest' | 'price_asc' | 'price_desc' | 'most_viewed'>(
    'latest'
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedSubcategory(searchParams.get('subcategory') || 'all');
    setSelectedCity(searchParams.get('city') || 'all');
    const typeParam = searchParams.get('type');
    if (
      typeParam === 'scrap' ||
      typeParam === 'machinery' ||
      typeParam === 'equipment' ||
      typeParam === 'surplus'
    ) {
      setSelectedType(typeParam);
    } else if (!typeParam) {
      setSelectedType('all');
    }
    const qParam = searchParams.get('q') || '';
    setSearchQuery(qParam);
    if (qParam) recordSearch(qParam);
    setCurrentPage(1);
  }, [searchParams, setSearchQuery, recordSearch]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>(INDUSTRIAL_HUB_CITIES.map((c) => c.city));
    listings.forEach((l) => {
      if (l.city) set.add(l.city);
    });
    return Array.from(set).sort();
  }, [listings]);

  const groupSlugsSet = useMemo(() => {
    if (selectedGroup === 'all') return null;
    return new Set(
      categories
        .filter((c) => c.primaryGroup === selectedGroup)
        .map((c) => c.slug)
    );
  }, [categories, selectedGroup]);

  const subcategoryOptions = useMemo(() => {
    const set = new Set<string>();
    if (selectedCategory !== 'all') {
      const cat = categories.find((c) => c.slug === selectedCategory);
      cat?.featuredSubcategories?.forEach((sub) => set.add(sub));
      listings.forEach((l) => {
        if (l.categorySlug === selectedCategory && l.subcategory) set.add(l.subcategory);
      });
    } else if (groupSlugsSet) {
      categories
        .filter((c) => groupSlugsSet.has(c.slug))
        .forEach((c) => c.featuredSubcategories?.forEach((sub) => set.add(sub)));
      listings.forEach((l) => {
        if (groupSlugsSet.has(l.categorySlug) && l.subcategory) set.add(l.subcategory);
      });
    } else {
      listings.forEach((l) => {
        if (l.subcategory) set.add(l.subcategory);
      });
    }
    return Array.from(set);
  }, [categories, listings, selectedCategory, groupSlugsSet]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : 0;
    const cap = maxPrice ? Number(maxPrice) : 0;
    const minQ = minQuantity ? Number(minQuantity) : 0;

    const nowMs = Date.now();
    const list = listings.filter((item) => {
      if (item.isDeleted) return false;
      if (item.status !== 'active') return false;
      if ((item.moderationStatus || 'approved') !== 'approved') return false;
      if (item.expiresAt && Date.parse(item.expiresAt) < nowMs) return false;
      if (groupSlugsSet && !groupSlugsSet.has(item.categorySlug)) return false;
      if (selectedCategory !== 'all' && item.categorySlug !== selectedCategory) return false;
      if (selectedSubcategory !== 'all') {
        const subNeedle = selectedSubcategory.toLowerCase();
        const itemSub = (item.subcategory || '').toLowerCase();
        if (itemSub !== subNeedle) {
          const keywords = subNeedle
            .split(/[\s/&,-]+/)
            .map((w) => w.trim())
            .filter((w) => w.length >= 3 && !['and', 'the', 'for', 'units', 'sets'].includes(w));
          const haySub = `${itemSub} ${item.title} ${item.materialType || ''} ${item.description}`.toLowerCase();
          if (keywords.length === 0 || !keywords.some((kw) => haySub.includes(kw))) {
            return false;
          }
        }
      }
      if (
        selectedCity !== 'all' &&
        !item.city.toLowerCase().includes(selectedCity.toLowerCase()) &&
        !item.location.toLowerCase().includes(selectedCity.toLowerCase())
      ) {
        return false;
      }
      if (selectedType !== 'all' && item.listingType !== selectedType) return false;
      if (selectedCondition !== 'all' && item.condition !== selectedCondition) return false;
      if (verifiedOnly && !item.sellerVerified) return false;
      if (minP > 0 && item.price < minP) return false;
      if (cap > 0 && (item.price <= 0 || item.price > cap)) return false;
      if (stockOnly && !(item.quantity > 0)) return false;
      if (minQ > 0 && item.quantity < minQ) return false;
      if (q) {
        const hay = `${item.listingCode} ${item.title} ${item.categoryName} ${
          item.subcategory || ''
        } ${item.materialType || ''} ${item.city} ${item.state} ${item.sellerCompany} ${
          item.description
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'latest' && !monetizationSettings.freeLaunchPhase) {
        const rank = (item: typeof a) => {
          const sp =
            item.isSponsored &&
            (!item.sponsoredUntil || new Date(item.sponsoredUntil).getTime() > nowMs)
              ? 4
              : 0;
          const bo =
            item.boostedUntil && new Date(item.boostedUntil).getTime() > nowMs ? 3 : 0;
          const fe =
            item.featured &&
            (!item.featuredUntil || new Date(item.featuredUntil).getTime() > nowMs)
              ? 1
              : 0;
          return sp + bo + fe;
        };
        const diff = rank(b) - rank(a);
        if (diff !== 0) return diff;
      }
      if (sortBy === 'price_asc') {
        const pa = a.price > 0 ? a.price : Number.MAX_SAFE_INTEGER;
        const pb = b.price > 0 ? b.price : Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'most_viewed') return (b.views || 0) - (a.views || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    listings,
    searchQuery,
    groupSlugsSet,
    selectedCategory,
    selectedSubcategory,
    selectedCity,
    selectedType,
    selectedCondition,
    verifiedOnly,
    minPrice,
    maxPrice,
    minQuantity,
    stockOnly,
    sortBy,
    monetizationSettings.freeLaunchPhase,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredListings.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedListings = filteredListings.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleReset = () => {
    setSearchQuery('');
    setSelectedGroup('all');
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedCity('all');
    setSelectedType('all');
    setSelectedCondition('all');
    setVerifiedOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setMinQuantity('');
    setStockOnly(false);
    setSortBy('latest');
    setCurrentPage(1);
    setSearchParams({});
  };

  const matchingSponsoredAd = useMemo(() => {
    if (activeAdCampaigns.length === 0) return null;
    return (
      activeAdCampaigns.find(
        (ad) =>
          ad.placement === 'category_sponsored' &&
          (selectedCategory === 'all' || ad.categorySlug === selectedCategory)
      ) ||
      activeAdCampaigns.find((ad) => ad.placement === 'homepage_banner') ||
      activeAdCampaigns[0]
    );
  }, [activeAdCampaigns, selectedCategory]);

  const activeCategoryName =
    categories.find((c) => c.slug === selectedCategory)?.name ||
    (selectedGroup !== 'all' ? selectedGroup : `All ${categories.length} Categories`);

  const trimmedQuery = searchQuery.trim();
  const isSavedCurrent =
    trimmedQuery.length > 0 &&
    savedSearches.some((q) => q.toLowerCase() === trimmedQuery.toLowerCase());

  const filterPanel = (
    <aside className="space-y-4 rounded-md border border-[#E5EAF0] bg-white p-5">
      <div className="flex items-center justify-between border-b border-[#E5EAF0] pb-3">
        <h2 className="font-display text-sm font-bold text-[#172B43]">Filter Products</h2>
        <button
          type="button"
          onClick={handleReset}
          className="text-xs font-semibold text-[#2457C5] hover:underline"
        >
          Reset All
        </button>
      </div>

      <label className="flex items-center justify-between gap-2 rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-[#172B43]">
        <span>Verified Suppliers Only</span>
        <input
          type="checkbox"
          checked={verifiedOnly}
          onChange={(e) => {
            setVerifiedOnly(e.target.checked);
            setCurrentPage(1);
          }}
          className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
        />
      </label>

      <div>
        <label htmlFor="filter-selectedGroup" className="block text-xs font-semibold text-[#172B43]">Primary Group</label>
        <select
          id="filter-selectedGroup"
            value={selectedGroup}
          onChange={(e) => {
            setSelectedGroup(e.target.value);
            setSelectedCategory('all');
            setSelectedSubcategory('all');
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        >
          <option value="all">All Industry Verticals</option>
          {PRIMARY_CATEGORY_GROUPS.map((grp) => (
            <option key={grp} value={grp}>
              {grp}
            </option>
          ))}
        </select>
      </div>

      {subcategoryOptions.length > 0 && (
        <div>
          <label htmlFor="filter-selectedSubcategory" className="block text-xs font-semibold text-[#172B43]">Subcategory</label>
          <select
            id="filter-selectedSubcategory"
            value={selectedSubcategory}
            onChange={(e) => {
              setSelectedSubcategory(e.target.value);
              setCurrentPage(1);
            }}
            className="mt-1.5 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
          >
            <option value="all">All Subcategories</option>
            {subcategoryOptions.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="filter-selectedCity" className="block text-xs font-semibold text-[#172B43]">
          Location / City
        </label>
        <div className="relative mt-1.5">
          <MapPin className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#667085]" />
          <select
            id="filter-selectedCity"
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] pl-8 pr-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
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
        <label htmlFor="filter-selectedType" className="block text-xs font-semibold text-[#172B43]">Listing Type</label>
        <select
          id="filter-selectedType"
            value={selectedType}
          onChange={(e) => {
            setSelectedType(e.target.value as typeof selectedType);
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        >
          <option value="all">All Asset Types</option>
          <option value="scrap">Industrial Scrap</option>
          <option value="machinery">Machinery</option>
          <option value="equipment">Industrial &amp; Factory Equipment</option>
          <option value="surplus">Surplus Materials</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-selectedCondition" className="block text-xs font-semibold text-[#172B43]">Condition</label>
        <select
          id="filter-selectedCondition"
            value={selectedCondition}
          onChange={(e) => {
            setSelectedCondition(e.target.value as typeof selectedCondition);
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        >
          <option value="all">Any Condition</option>
          <option value="New / Unused">New / Unused</option>
          <option value="Used Operational">Used Operational</option>
          <option value="Refurbished">Refurbished</option>
          <option value="Industrial Scrap / Arising">Industrial Scrap / Arising</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="filter-minPrice" className="block text-xs font-semibold text-[#172B43]">Min Price (₹)</label>
          <input
            type="number"
            min={0}
            id="filter-minPrice"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="0"
            className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2 font-mono text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="filter-maxPrice" className="block text-xs font-semibold text-[#172B43]">Max Price (₹)</label>
          <input
            type="number"
            min={0}
            id="filter-maxPrice"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Any"
            className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2 font-mono text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="filter-minQuantity" className="block text-xs font-semibold text-[#172B43]">
          Min Stock Quantity
        </label>
        <input
          type="number"
          min={0}
          id="filter-minQuantity"
            value={minQuantity}
          onChange={(e) => {
            setMinQuantity(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="e.g. 5"
          className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 font-mono text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        />
      </div>

      <label className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-[#E5EAF0] px-3 text-xs font-semibold text-[#172B43]">
        In stock only
        <input type="checkbox" checked={stockOnly} onChange={(event) => {
          setStockOnly(event.target.checked);
          setCurrentPage(1);
        }} />
      </label>

      <div>
        <p className="mb-2 text-xs font-semibold text-[#172B43]">
          Industrial Categories ({categories.length})
        </p>
        <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSubcategory('all');
              setCurrentPage(1);
            }}
            className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#10243A] font-semibold text-white'
                : 'text-[#172B43] hover:bg-[#F5F7FA]'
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
                setSelectedSubcategory('all');
                setSelectedGroup('all');
                setCurrentPage(1);
              }}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                selectedCategory === cat.slug
                  ? 'bg-[#2457C5] font-semibold text-white'
                  : 'text-[#667085] hover:bg-[#F5F7FA] hover:text-[#172B43]'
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
    <div className="min-h-screen bg-[#F5F7FA] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E5EAF0] pb-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-[#10243A]">{t('Buy Material', 'सामग्री खरीदें')}</h1>
            <p className="mt-1.5 text-sm text-[#667085]">
              Showing <span className="font-mono font-semibold text-[#10243A] tabular-nums">{filteredListings.length}</span>{' '}
              active products in {activeCategoryName}
              {selectedSubcategory !== 'all' ? ` · ${selectedSubcategory}` : ''}
              {selectedCity !== 'all' ? ` · ${selectedCity}` : ''}.
            </p>
          </div>
        </div>

        {/* Search & Sort Bar */}
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-[#E5EAF0] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2.5 px-2">
            <Search className="h-4 w-4 shrink-0 text-[#667085]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  recordSearch(searchQuery.trim());
                }
              }}
              aria-label={t('Search for material', 'सामग्री खोजें')}
              placeholder={t('Search by material or city', 'सामग्री या शहर से खोजें')}
              className="min-h-11 w-full min-w-0 text-base text-[#172B43] placeholder:text-[#667085] focus:outline-none"
            />
            {trimmedQuery && (
              <>
                <button
                  type="button"
                  onClick={() => toggleSavedSearch(trimmedQuery)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                    isSavedCurrent
                      ? 'border-[#2457C5] bg-[#2457C5] text-white'
                      : 'border-[#E5EAF0] text-[#172B43] hover:border-[#2457C5]'
                  }`}
                >
                  <Bookmark className="h-3 w-3" />
                  <span>{isSavedCurrent ? 'Saved' : 'Save Search'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#667085] hover:text-[#172B43]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#E5EAF0] pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((p) => !p)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172B43] " aria-expanded={mobileFiltersOpen} aria-controls="marketplace-filters"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{t('Filters', 'फ़िल्टर')}</span>
            </button>

            <label htmlFor="mkt-sort" className="text-xs font-medium text-[#667085]">
              Sort:
            </label>
            <select
              id="mkt-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
            >
              <option value="latest">Latest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="most_viewed">Most Viewed</option>
            </select>

            {compareIds.length > 0 && <Link
              to="/compare"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                compareIds.length > 0
                  ? 'border-[#2457C5] bg-[#2457C5]/10 text-[#2457C5]'
                  : 'border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA]'
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>Compare ({compareIds.length})</span>
            </Link>}
          </div>
        </div>

        {(savedSearches.length > 0 || recentSearches.length > 0) && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs">
            {savedSearches.slice(0, 4).map((term) => (
              <button
                key={`saved-${term}`}
                type="button"
                onClick={() => {
                  setSearchQuery(term);
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#2457C5]/30 bg-white px-2.5 py-1 font-semibold text-[#2457C5] hover:bg-[#2457C5]/5"
              >
                <Bookmark className="h-3 w-3" />
                <span>{term}</span>
              </button>
            ))}
            {recentSearches
              .filter((r) => !savedSearches.includes(r))
              .slice(0, 4)
              .map((term) => (
                <button
                  key={`rec-${term}`}
                  type="button"
                  onClick={() => {
                    setSearchQuery(term);
                    setCurrentPage(1);
                  }}
                  className="rounded-md border border-[#E5EAF0] bg-white px-2.5 py-1 text-[#667085] hover:border-[#2457C5] hover:text-[#172B43]"
                >
                  {term}
                </button>
              ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div id="marketplace-filters" className="lg:col-span-3" hidden={!mobileFiltersOpen}>{filterPanel}</div>

          <div className={mobileFiltersOpen ? 'lg:col-span-9 min-w-0' : 'lg:col-span-12 min-w-0'}>
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-[#E5EAF0] bg-white p-2">
              {(
                [
                  { id: 'all', label: t('All materials', 'सभी सामग्री') },
                  { id: 'scrap', label: t('Scrap metal', 'धातु स्क्रैप') },
                  { id: 'machinery', label: t('Machinery', 'मशीनें') },
                  { id: 'equipment', label: t('Electrical equipment', 'बिजली के उपकरण') },
                  { id: 'surplus', label: t('Surplus material', 'अतिरिक्त सामग्री') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedType(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedType === tab.id
                      ? 'bg-[#10243A] text-white'
                      : 'text-[#667085] hover:bg-[#F5F7FA] hover:text-[#172B43]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {selectedCategory !== 'all' && subcategoryOptions.length > 0 && (
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#667085]">Subcategories:</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubcategory('all');
                    setCurrentPage(1);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    selectedSubcategory === 'all'
                      ? 'border-[#10243A] bg-[#10243A] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#172B43] hover:border-[#2457C5]'
                  }`}
                >
                  All in {activeCategoryName}
                </button>
                {subcategoryOptions.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => {
                      setSelectedSubcategory(sub);
                      setCurrentPage(1);
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selectedSubcategory === sub
                        ? 'border-[#2457C5] bg-[#2457C5] text-white'
                        : 'border-[#E5EAF0] bg-white text-[#172B43] hover:border-[#2457C5]'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}

            {!monetizationSettings.freeLaunchPhase && matchingSponsoredAd && (
              <Link
                to={matchingSponsoredAd.targetUrl || '/marketplace'}
                onClick={() => trackAdCampaignEvent(matchingSponsoredAd.id, 'click')}
                className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#2457C5]/30 bg-[#10243A] px-5 py-4 text-white transition-colors hover:bg-[#17324F]"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs font-semibold text-[#F29D38]">
                    Sponsored Partner · {matchingSponsoredAd.companyName}
                  </span>
                  <h3 className="mt-0.5 font-display text-sm font-bold text-white sm:text-base">
                    {matchingSponsoredAd.headline}
                  </h3>
                  {matchingSponsoredAd.subheadline && (
                    <p className="mt-0.5 text-xs text-slate-300">
                      {matchingSponsoredAd.subheadline}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-md bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white">
                  Explore Supplier →
                </span>
              </Link>
            )}

            {listingsLoading ? (
              <p role="status" className="rounded-lg border border-slate-200 bg-white p-6 text-slate-600">Loading materials…</p>
            ) : listingsError ? (
              <div role="alert" className="rounded-lg border border-slate-200 bg-white p-6">
                <p>Could not load current listings.</p>
                <button type="button" className="easy-btn mt-3" onClick={() => void refreshListings()}>Try again</button>
              </div>
            ) : pagedListings.length === 0 ? (
              <div className="rounded-md border border-[#E5EAF0] bg-white p-12 text-center">
                <h3 className="font-display text-lg font-bold text-[#172B43]">
                  No materials match your search
                </h3>
                <p className="mt-2 text-sm text-[#667085]">
                  Try a shorter product name or clear a filter to see more results.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-5 inline-flex items-center rounded-md bg-[#10243A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2457C5]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {pagedListings.map((listing, index) => (
                    <ListingCard key={listing.id} listing={listing} eagerImage={index < 2} />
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

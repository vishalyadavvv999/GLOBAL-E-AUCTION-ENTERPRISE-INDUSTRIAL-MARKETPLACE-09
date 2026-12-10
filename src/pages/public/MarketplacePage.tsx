import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  FolderOpen,
  Gavel,
  Heart,
  LayoutGrid,
  List,
  MapPin,
  Package,
  PlusCircle,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES, PRIMARY_CATEGORY_GROUPS } from '../../data/categories';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { Pagination } from '../../components/common/Pagination';
import { DemoBanner } from '../../components/common/DemoBanner';
import { ListingCondition, ListingType } from '../../types';
import { formatINR } from '../../utils/formatters';

const PAGE_SIZE = 12;
const ENTERPRISE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const MarketplacePage: React.FC = () => {
  const {
    listings,
    categories,
    compareIds,
    watchlist,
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
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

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
  const [savedOnly, setSavedOnly] = useState(searchParams.get('saved') === '1');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minQuantity, setMinQuantity] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'price_asc' | 'price_desc' | 'most_viewed'>(
    'latest'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Search autocomplete suggestions dropdown
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedSubcategory(searchParams.get('subcategory') || 'all');
    setSelectedCity(searchParams.get('city') || 'all');
    setSavedOnly(searchParams.get('saved') === '1');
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

  const activeBaseListings = useMemo(() => {
    const nowMs = Date.now();
    return listings.filter(
      (item) =>
        !item.isDeleted &&
        item.status === 'active' &&
        (item.moderationStatus || 'approved') === 'approved' &&
        (!item.expiresAt || Date.parse(item.expiresAt) >= nowMs)
    );
  }, [listings]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>(INDUSTRIAL_HUB_CITIES.map((c) => c.city));
    activeBaseListings.forEach((l) => {
      if (l.city) set.add(l.city);
    });
    return Array.from(set).sort();
  }, [activeBaseListings]);

  const categoryCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    activeBaseListings.forEach((l) => {
      counts.set(l.categorySlug, (counts.get(l.categorySlug) || 0) + 1);
    });
    return counts;
  }, [activeBaseListings]);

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
      activeBaseListings.forEach((l) => {
        if (l.categorySlug === selectedCategory && l.subcategory) set.add(l.subcategory);
      });
    } else if (groupSlugsSet) {
      categories
        .filter((c) => groupSlugsSet.has(c.slug))
        .forEach((c) => c.featuredSubcategories?.forEach((sub) => set.add(sub)));
      activeBaseListings.forEach((l) => {
        if (groupSlugsSet.has(l.categorySlug) && l.subcategory) set.add(l.subcategory);
      });
    } else {
      activeBaseListings.forEach((l) => {
        if (l.subcategory) set.add(l.subcategory);
      });
    }
    return Array.from(set);
  }, [categories, activeBaseListings, selectedCategory, groupSlugsSet]);

  const trimmedQuery = searchQuery.trim();

  // Live Autocomplete Suggestions for Marketplace Search Box
  const autocompleteSuggestions = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) {
      return { cats: [], cities: [], items: [] };
    }
    const cats = categories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.hsnChapter.toLowerCase().includes(q) ||
          c.featuredSubcategories.some((s) => s.toLowerCase().includes(q))
      )
      .slice(0, 3);
    const cities = cityOptions.filter((c) => c.toLowerCase().includes(q)).slice(0, 3);
    const items = activeBaseListings
      .filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.categoryName.toLowerCase().includes(q) ||
          l.listingCode.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q) ||
          l.sellerCompany.toLowerCase().includes(q)
      )
      .slice(0, 4);
    return { cats, cities, items };
  }, [trimmedQuery, categories, cityOptions, activeBaseListings]);

  const filteredListings = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    const minP = minPrice ? Number(minPrice) : 0;
    const cap = maxPrice ? Number(maxPrice) : 0;
    const minQ = minQuantity ? Number(minQuantity) : 0;
    const nowMs = Date.now();

    const list = activeBaseListings.filter((item) => {
      if (savedOnly && !watchlist.includes(item.id)) return false;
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
    activeBaseListings,
    savedOnly,
    watchlist,
    trimmedQuery,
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
    setSavedOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setMinQuantity('');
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

  const isSavedCurrent =
    trimmedQuery.length > 0 &&
    savedSearches.some((q) => q.toLowerCase() === trimmedQuery.toLowerCase());

  const activeFilterTags = useMemo(() => {
    const tags: { key: string; label: string; onClear: () => void }[] = [];
    if (savedOnly) {
      tags.push({ key: 'saved', label: 'Wishlist Only', onClear: () => setSavedOnly(false) });
    }
    if (verifiedOnly) {
      tags.push({ key: 'verified', label: 'Verified Suppliers', onClear: () => setVerifiedOnly(false) });
    }
    if (selectedGroup !== 'all') {
      tags.push({
        key: 'group',
        label: selectedGroup,
        onClear: () => setSelectedGroup('all'),
      });
    }
    if (selectedCategory !== 'all') {
      const name = categories.find((c) => c.slug === selectedCategory)?.name || selectedCategory;
      tags.push({
        key: 'cat',
        label: `Category: ${name}`,
        onClear: () => {
          setSelectedCategory('all');
          setSelectedSubcategory('all');
        },
      });
    }
    if (selectedSubcategory !== 'all') {
      tags.push({
        key: 'sub',
        label: selectedSubcategory,
        onClear: () => setSelectedSubcategory('all'),
      });
    }
    if (selectedCity !== 'all') {
      tags.push({
        key: 'city',
        label: `City: ${selectedCity}`,
        onClear: () => setSelectedCity('all'),
      });
    }
    if (selectedType !== 'all') {
      tags.push({
        key: 'type',
        label: `Type: ${selectedType}`,
        onClear: () => setSelectedType('all'),
      });
    }
    if (selectedCondition !== 'all') {
      tags.push({
        key: 'cond',
        label: selectedCondition,
        onClear: () => setSelectedCondition('all'),
      });
    }
    if (minPrice || maxPrice) {
      tags.push({
        key: 'price',
        label: `Price: ₹${minPrice || '0'} – ${maxPrice ? `₹${maxPrice}` : 'Any'}`,
        onClear: () => {
          setMinPrice('');
          setMaxPrice('');
        },
      });
    }
    if (minQuantity) {
      tags.push({
        key: 'qty',
        label: `Min Qty: ${minQuantity}`,
        onClear: () => setMinQuantity(''),
      });
    }
    return tags;
  }, [
    savedOnly,
    verifiedOnly,
    selectedGroup,
    selectedCategory,
    selectedSubcategory,
    selectedCity,
    selectedType,
    selectedCondition,
    minPrice,
    maxPrice,
    minQuantity,
    categories,
  ]);

  const filterPanel = (
    <aside className="space-y-4 rounded-md border border-[#E5EAF0] bg-white p-5">
      <div className="flex items-center justify-between border-b border-[#E5EAF0] pb-3">
        <h2 className="font-display text-sm font-bold text-[#10243A]">Filter Products</h2>
        <button
          type="button"
          onClick={handleReset}
          className="text-xs font-semibold text-[#2457C5] hover:underline"
        >
          Reset All
        </button>
      </div>

      <div className="space-y-2">
        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-[#172B43] hover:border-[#2457C5]/40">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Verified Suppliers Only</span>
          </span>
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

        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-[#172B43] hover:border-[#2457C5]/40">
          <span className="inline-flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-rose-600" />
            <span>Saved Wishlist ({watchlist.length})</span>
          </span>
          <input
            type="checkbox"
            checked={savedOnly}
            onChange={(e) => {
              setSavedOnly(e.target.checked);
              setCurrentPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
          />
        </label>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#10243A]">Industry Group</label>
        <select
          value={selectedGroup}
          onChange={(e) => {
            setSelectedGroup(e.target.value);
            setSelectedCategory('all');
            setSelectedSubcategory('all');
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        >
          <option value="all">All 12 Industry Verticals</option>
          {PRIMARY_CATEGORY_GROUPS.map((grp) => (
            <option key={grp} value={grp}>
              {grp}
            </option>
          ))}
        </select>
      </div>

      {subcategoryOptions.length > 0 && (
        <div>
          <label className="block text-xs font-semibold text-[#10243A]">Subcategory</label>
          <select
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
        <label className="block text-xs font-semibold text-[#10243A]">Location / City</label>
        <div className="relative mt-1.5">
          <MapPin className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#667085]" />
          <select
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] pl-8 pr-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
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
        <label className="block text-xs font-semibold text-[#10243A]">Listing Type</label>
        <select
          value={selectedType}
          onChange={(e) => {
            setSelectedType(e.target.value as typeof selectedType);
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        >
          <option value="all">All Asset Types</option>
          <option value="scrap">Industrial Scrap</option>
          <option value="machinery">Machinery</option>
          <option value="equipment">Industrial &amp; Electrical Equipment</option>
          <option value="surplus">Factory Surplus Materials</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#10243A]">Condition</label>
        <select
          value={selectedCondition}
          onChange={(e) => {
            setSelectedCondition(e.target.value as typeof selectedCondition);
            setCurrentPage(1);
          }}
          className="mt-1.5 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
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
          <label className="block text-xs font-semibold text-[#10243A]">Min Price (₹)</label>
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="0"
            className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2 font-mono text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#10243A]">Max Price (₹)</label>
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Any"
            className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2 font-mono text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#10243A]">Min Stock Quantity</label>
        <input
          type="number"
          min={0}
          value={minQuantity}
          onChange={(e) => {
            setMinQuantity(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="e.g. 5"
          className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 font-mono text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-[#10243A]">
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
            <span className="font-mono text-[11px] opacity-80 tabular-nums">
              {activeBaseListings.length}
            </span>
          </button>
          {categories.map((cat) => {
            const count = categoryCountMap.get(cat.slug) || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setSelectedSubcategory('all');
                  setSelectedGroup('all');
                  setCurrentPage(1);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                  selectedCategory === cat.slug
                    ? 'bg-[#2457C5] font-semibold text-white'
                    : 'text-[#667085] hover:bg-[#F5F7FA] hover:text-[#172B43]'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className="shrink-0 font-mono text-[11px] opacity-80 tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clear separation notice linking Official E-Auctions */}
      <div className="rounded-lg border border-[#17304F] bg-[#0F233C] p-4 text-white">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#93C5FD]">
          <Gavel className="h-3.5 w-3.5" />
          <span>Official E-Auctions</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
          Looking for EMD-backed Forward, Reverse, or Bank SARFAESI bidding lots?
        </p>
        <Link
          to="/auctions"
          className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#93C5FD]"
        >
          <span>Open E-Auction Portal</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      {/* Crisp Enterprise Catalogue Header */}
      <div className="border-b border-[#E5EAF0] bg-white py-7">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-[#667085]">
            <Link to="/" className="hover:text-[#2457C5]">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-[#10243A]">Product Catalogue</span>
            {selectedCategory !== 'all' && (
              <>
                <span>/</span>
                <span className="font-semibold text-[#2457C5]">{activeCategoryName}</span>
              </>
            )}
          </div>

          <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                {monetizationSettings.freeLaunchPhase
                  ? "GLOBAL E-MARKETPLACE · India's Industrial Marketplace for Smarter Trade"
                  : 'GLOBAL E-MARKETPLACE · Enterprise B2B Sourcing'}
              </p>
              <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#10243A] sm:text-3xl">
                Industrial Products &amp; Materials Catalogue
              </h1>
              <p className="mt-1.5 text-sm text-[#667085]">
                Showing{' '}
                <span className="font-mono font-semibold text-[#10243A] tabular-nums">
                  {filteredListings.length}
                </span>{' '}
                active products in {activeCategoryName}
                {selectedSubcategory !== 'all' ? ` · ${selectedSubcategory}` : ''}
                {selectedCity !== 'all' ? ` · ${selectedCity}` : ''}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/categories"
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E5EAF0] bg-white px-3.5 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#2457C5]" />
                <span>All {categories.length} Categories</span>
              </Link>
              <Link
                to="/bulk-upload"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5EAF0] bg-white px-3.5 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
              >
                Bulk Excel Upload
              </Link>
              <Link
                to="/post-ad"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#2457C5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8] whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Post Free Product Ad</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
        <DemoBanner className="mb-5" />

        {/* Search Autocomplete + Sort + Wishlist + View Switcher Bar */}
        <div className="mb-4 flex flex-col gap-3 rounded-md border border-[#E5EAF0] bg-white p-3 lg:flex-row lg:items-center lg:justify-between">
          <div ref={searchWrapRef} className="relative flex-1">
            <div className="flex items-center gap-2.5 px-2">
              <Search className="h-4 w-4 shrink-0 text-[#667085]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSuggestionsOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                  setSuggestionsOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    recordSearch(searchQuery.trim());
                    setSuggestionsOpen(false);
                  } else if (e.key === 'Escape') {
                    setSuggestionsOpen(false);
                  }
                }}
                placeholder="Search machinery, scrap, city, seller company, or listing code..."
                aria-label="Search marketplace catalogue"
                className="h-9 w-full text-sm text-[#172B43] placeholder:text-[#667085] focus:outline-none"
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

            {/* Live Autocomplete Dropdown */}
            {suggestionsOpen &&
              trimmedQuery &&
              (autocompleteSuggestions.cats.length > 0 ||
                autocompleteSuggestions.cities.length > 0 ||
                autocompleteSuggestions.items.length > 0) && (
                <div className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-md border border-[#E5EAF0] bg-white shadow-xl">
                  <div className="max-h-96 divide-y divide-[#E5EAF0] overflow-y-auto">
                    {autocompleteSuggestions.cats.length > 0 && (
                      <div className="p-2">
                        <p className="px-2 py-1 text-[11px] font-semibold text-[#667085]">
                          Matching Categories
                        </p>
                        <div className="flex flex-wrap gap-1.5 px-2 py-1">
                          {autocompleteSuggestions.cats.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setSelectedCategory(cat.slug);
                                setSearchQuery('');
                                setSuggestionsOpen(false);
                                setCurrentPage(1);
                              }}
                              className="inline-flex items-center gap-1.5 rounded border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1 text-xs font-semibold text-[#10243A] hover:border-[#2457C5] hover:text-[#2457C5]"
                            >
                              <FolderOpen className="h-3 w-3 text-[#2457C5]" />
                              <span>{cat.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {autocompleteSuggestions.cities.length > 0 && (
                      <div className="p-2">
                        <p className="px-2 py-1 text-[11px] font-semibold text-[#667085]">
                          Matching Locations
                        </p>
                        <div className="flex flex-wrap gap-1.5 px-2 py-1">
                          {autocompleteSuggestions.cities.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => {
                                setSelectedCity(c);
                                setSearchQuery('');
                                setSuggestionsOpen(false);
                                setCurrentPage(1);
                              }}
                              className="inline-flex items-center gap-1 rounded border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1 text-xs font-semibold text-[#172B43] hover:border-[#2457C5] hover:text-[#2457C5]"
                            >
                              <MapPin className="h-3 w-3 text-[#2457C5]" />
                              <span>{c}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {autocompleteSuggestions.items.length > 0 && (
                      <div className="p-2">
                        <p className="px-2 py-1 text-[11px] font-semibold text-[#667085]">
                          Direct Product Matches
                        </p>
                        {autocompleteSuggestions.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              recordSearch(trimmedQuery);
                              setSuggestionsOpen(false);
                              navigate(`/listing/${item.id}`);
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded px-2.5 py-2 text-left hover:bg-[#F5F7FA]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#10243A]">
                                {item.title}
                              </p>
                              <p className="truncate text-[11px] text-[#667085]">
                                <Package className="mr-1 inline h-3 w-3 text-[#2457C5]" />
                                {item.categoryName} · {item.city}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-xs font-bold text-[#10243A] tabular-nums">
                              {item.price > 0 ? formatINR(item.price) : 'Request Price'}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#E5EAF0] pt-2.5 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((p) => !p)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172B43] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#2457C5]" />
              <span>Filters</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSavedOnly((prev) => !prev);
                setCurrentPage(1);
              }}
              aria-pressed={savedOnly}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                savedOnly
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-[#E5EAF0] bg-white text-[#172B43] hover:border-[#2457C5]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : 'text-rose-500'}`} />
              <span>Wishlist ({watchlist.length})</span>
            </button>

            <Link
              to="/compare"
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                compareIds.length > 0
                  ? 'border-[#2457C5] bg-[#2457C5]/10 text-[#2457C5]'
                  : 'border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA]'
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>Compare ({compareIds.length})</span>
            </Link>

            <div className="flex items-center gap-1.5">
              <label htmlFor="mkt-sort" className="text-xs font-medium text-[#667085]">
                Sort:
              </label>
              <select
                id="mkt-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-9 rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              >
                <option value="latest">Latest First</option>
                <option value="most_viewed">Most Viewed</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <div className="hidden items-center rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-0.5 sm:inline-flex">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#10243A] shadow-2xs'
                    : 'text-[#667085] hover:text-[#10243A]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-[#10243A] shadow-2xs'
                    : 'text-[#667085] hover:text-[#10243A]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Saved / Recent Search Quick Chips */}
        {(savedSearches.length > 0 || recentSearches.length > 0) && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-semibold text-[#667085]">Quick Searches:</span>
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

        {/* Active Filter Tags Strip */}
        {activeFilterTags.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#667085]">Active Filters:</span>
            {activeFilterTags.map((tag) => (
              <button
                key={tag.key}
                type="button"
                onClick={() => {
                  tag.onClear();
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2457C5]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#10243A] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
              >
                <span>{tag.label}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-[#2457C5] hover:underline"
            >
              Clear All
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="hidden lg:col-span-3 lg:block">{filterPanel}</div>

          <AnimatePresence>
            {mobileFiltersOpen && (
              <motion.div
                initial={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                animate={prefersReducedMotion ? undefined : { opacity: 1, height: 'auto' }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: ENTERPRISE_EASE }}
                className="overflow-hidden lg:hidden"
              >
                {filterPanel}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="mt-3 flex h-10 w-full items-center justify-center rounded-md bg-[#10243A] text-xs font-semibold text-white"
                >
                  Show {filteredListings.length} Matching Products
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="lg:col-span-9">
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-[#E5EAF0] bg-white p-2">
              {(
                [
                  { id: 'all', label: 'All Assets' },
                  { id: 'scrap', label: 'Scrap Metals' },
                  { id: 'machinery', label: 'Machinery & CNC' },
                  { id: 'equipment', label: 'Plant & Electrical' },
                  { id: 'surplus', label: 'Surplus Materials' },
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
                className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#2563EB]/30 bg-[#0F233C] px-5 py-4 text-white transition-colors hover:bg-[#17304F]"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs font-semibold text-[#93C5FD]">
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

            {pagedListings.length === 0 ? (
              <div className="rounded-md border border-[#E5EAF0] bg-white p-12 text-center">
                <h3 className="font-display text-lg font-bold text-[#10243A]">
                  No matching industrial listings found
                </h3>
                <p className="mt-2 text-sm text-[#667085]">
                  Try widening your city, category, subcategory, condition, wishlist, or budget filter.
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
                <div
                  className={
                    viewMode === 'list'
                      ? 'space-y-4'
                      : 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
                  }
                >
                  {pagedListings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} layout={viewMode} />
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

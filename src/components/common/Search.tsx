import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Clock,
  FolderOpen,
  Gavel,
  MapPin,
  Package,
  Search as SearchIcon,
  X,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES } from '../../data/categories';
import { useMarketLanguage } from '../../usability/language';
import { formatINR } from '../../utils/formatters';

export interface SearchProps {
  variant?: 'navbar' | 'mobile';
  onNavigate?: () => void;
  showSubmit?: boolean;
}

type SearchResultEntry =
  | { type: 'category'; id: string; slug: string; name: string }
  | {
      type: 'listing';
      id: string;
      code: string;
      title: string;
      categoryName: string;
      city: string;
      price: number;
      priceUnit: string;
    }
  | {
      type: 'auction';
      id: string;
      code: string;
      title: string;
      categoryName: string;
      currentBid: number;
      status: string;
    };

export const Search: React.FC<SearchProps> = ({
  variant = 'navbar',
  onNavigate,
  showSubmit = false,
}) => {
  const {
    categories,
    searchQuery,
    setSearchQuery,
    searchListings,
    searchAuctions,
    recentSearches,
    savedSearches,
    recordSearch,
    toggleSavedSearch,
  } = useMarketplace();
  const navigate = useNavigate();
  const { t } = useMarketLanguage();

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const instructionsId = useId();

  const trimmed = searchQuery.trim();

  const matchingCategories = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return categories
      .filter(
        (cat) =>
          cat.name.toLowerCase().includes(q) ||
          cat.slug.toLowerCase().includes(q) ||
          (cat.primaryGroup || '').toLowerCase().includes(q) ||
          cat.hsnChapter.toLowerCase().includes(q) ||
          cat.featuredSubcategories.some((s) => s.toLowerCase().includes(q))
      )
      .slice(0, 3);
  }, [categories, trimmed]);

  const matchingCities = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return INDUSTRIAL_HUB_CITIES.filter(
      (c) => c.city.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    ).slice(0, 3);
  }, [trimmed]);

  const matchingListings = useMemo(() => {
    if (!trimmed) return [];
    return searchListings(trimmed).slice(0, 5);
  }, [searchListings, trimmed]);

  const matchingAuctions = useMemo(() => {
    if (!trimmed) return [];
    return searchAuctions(trimmed).slice(0, 3);
  }, [searchAuctions, trimmed]);

  const flatResults: SearchResultEntry[] = useMemo(() => {
    const entries: SearchResultEntry[] = [];
    for (const cat of matchingCategories) {
      entries.push({ type: 'category', id: cat.id, slug: cat.slug, name: cat.name });
    }
    for (const lst of matchingListings) {
      entries.push({
        type: 'listing',
        id: lst.id,
        code: lst.listingCode,
        title: lst.title,
        categoryName: lst.categoryName,
        city: lst.city,
        price: lst.price,
        priceUnit: lst.priceUnit,
      });
    }
    for (const lot of matchingAuctions) {
      entries.push({
        type: 'auction',
        id: lot.id,
        code: lot.auctionCode,
        title: lot.title,
        categoryName: lot.categoryName,
        currentBid: lot.currentBid,
        status: lot.status,
      });
    }
    return entries;
  }, [matchingCategories, matchingListings, matchingAuctions]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [trimmed]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (variant !== 'navbar' && !showSubmit) return;
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, [variant, showSubmit]);

  const goToUrl = (url: string, queryToRecord?: string) => {
    if (queryToRecord) {
      recordSearch(queryToRecord);
    } else if (trimmed) {
      recordSearch(trimmed);
    }
    setOpen(false);
    setActiveIndex(-1);
    onNavigate?.();
    navigate(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && flatResults[activeIndex]) {
      const selected = flatResults[activeIndex];
      if (selected.type === 'category') {
        goToUrl(`/marketplace?category=${encodeURIComponent(selected.slug)}`, selected.name);
      } else if (selected.type === 'listing') {
        goToUrl(`/listing/${selected.id}`, selected.title);
      } else {
        goToUrl(`/auction/${selected.id}`, selected.title);
      }
      return;
    }

    if (trimmed) {
      goToUrl(`/marketplace?q=${encodeURIComponent(trimmed)}`, trimmed);
    } else {
      goToUrl('/marketplace');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open || flatResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatResults.length - 1 : prev - 1));
    }
  };

  const isSavedCurrent =
    trimmed.length > 0 &&
    savedSearches.some((q) => q.toLowerCase() === trimmed.toLowerCase());

  return (
    <div
      ref={containerRef}
      className={`relative ${variant === 'mobile' ? 'w-full' : 'w-56 xl:w-64'}`}
    >
      <form className={showSubmit ? "gem-search-form" : undefined} onSubmit={handleSubmit} role="search" aria-label="Global marketplace search">
        <div className="relative flex min-w-0 flex-1 items-center">
          <SearchIcon className="pointer-events-none absolute left-3 h-4 w-4 text-[#667085]" />
          <input
            ref={inputRef}
            type="search"
            value={searchQuery}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t("Search for material", "सामग्री खोजें")}
            aria-label={t("Search for material", "सामग्री खोजें")}
            aria-describedby={instructionsId}
            className="h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] pl-9 pr-8 text-xs text-[#172B43] placeholder:text-[#667085] transition-colors focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="absolute right-2.5 text-[#667085] hover:text-[#172B43]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            variant === 'navbar' && (
              <kbd className="pointer-events-none absolute right-2 hidden rounded border border-[#E5EAF0] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#667085] xl:inline-block">
                ⌘K
              </kbd>
            )
          )}
        </div>
        {showSubmit && <button className="gem-search-submit" type="submit">{t("Search", "खोजें")}</button>}
      </form>
      <p id={instructionsId} className="sr-only">
        Press Enter to search. Use the arrow keys to browse matching products, categories, or auctions.
      </p>

      {/* Empty-query smart dropdown: recent & saved searches */}
      {open && !trimmed && (recentSearches.length > 0 || savedSearches.length > 0) && (
        <div
          className={`absolute z-50 mt-2 overflow-hidden rounded-xl border border-[#E5EAF0] bg-white shadow-xl ${
            variant === 'mobile' ? 'left-0 right-0' : 'right-0 w-[380px] max-w-[92vw]'
          }`}
        >
          <div className="divide-y divide-[#E5EAF0] p-2">
            {savedSearches.length > 0 && (
              <div className="pb-2">
                <p className="px-2.5 py-1 text-[11px] font-semibold text-[#667085]">
                  Saved Searches
                </p>
                <div className="space-y-0.5">
                  {savedSearches.slice(0, 4).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setSearchQuery(q);
                        goToUrl(`/marketplace?q=${encodeURIComponent(q)}`, q);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[#172B43] hover:bg-[#F5F7FA]"
                    >
                      <Bookmark className="h-3.5 w-3.5 text-[#2457C5]" />
                      <span className="truncate">{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {recentSearches.length > 0 && (
              <div className="pt-2">
                <p className="px-2.5 py-1 text-[11px] font-semibold text-[#667085]">
                  Recent Searches
                </p>
                <div className="space-y-0.5">
                  {recentSearches.slice(0, 5).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setSearchQuery(q);
                        goToUrl(`/marketplace?q=${encodeURIComponent(q)}`, q);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#667085] hover:bg-[#F5F7FA] hover:text-[#172B43]"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span className="truncate">{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {open && trimmed && (
        <div
          className={`absolute z-50 mt-2 overflow-hidden rounded-xl border border-[#E5EAF0] bg-white shadow-xl ${
            variant === 'mobile' ? 'left-0 right-0' : 'right-0 w-[440px] max-w-[92vw]'
          }`}
        >
          {flatResults.length === 0 && matchingCities.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-xs font-medium text-[#172B43]">
                No products, categories, or catalogues match &ldquo;{trimmed}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => goToUrl(`/marketplace?q=${encodeURIComponent(trimmed)}`, trimmed)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2457C5] hover:underline"
              >
                <span>Search full Buy &amp; Sell marketplace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="max-h-[440px] divide-y divide-[#E5EAF0] overflow-y-auto">
              {matchingCategories.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold text-[#667085]">
                    Categories
                  </p>
                  <div className="space-y-0.5">
                    {matchingCategories.map((cat, idx) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          goToUrl(`/marketplace?category=${encodeURIComponent(cat.slug)}`, cat.name)
                        }
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                          activeIndex === idx
                            ? 'bg-[#2457C5]/10 text-[#2457C5]'
                            : 'text-[#172B43] hover:bg-[#F5F7FA]'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate font-medium">
                          <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#2457C5]" />
                          <span className="truncate">{cat.name}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchingCities.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[#667085]">
                    Industrial Hubs
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-2 py-1">
                    {matchingCities.map((c) => (
                      <button
                        key={c.city}
                        type="button"
                        onClick={() =>
                          goToUrl(`/marketplace?city=${encodeURIComponent(c.city)}`, c.city)
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-medium text-[#172B43] hover:border-[#2457C5]"
                      >
                        <MapPin className="h-3 w-3 text-[#2457C5]" />
                        {c.city}, {c.state}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchingListings.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold text-[#667085]">
                    Free Buy &amp; Sell Products
                  </p>
                  <div className="space-y-0.5">
                    {matchingListings.map((lst, idx) => {
                      const flatIdx = matchingCategories.length + idx;
                      return (
                        <button
                          key={lst.id}
                          type="button"
                          onClick={() => goToUrl(`/listing/${lst.id}`, lst.title)}
                          className={`flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left ${
                            activeIndex === flatIdx ? 'bg-[#2457C5]/10' : 'hover:bg-[#F5F7FA]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <Package className="h-3 w-3 shrink-0 text-emerald-600" />
                              <span className="font-mono font-semibold text-[#2457C5]">
                                {lst.listingCode}
                              </span>
                              <span className="text-[#667085]">·</span>
                              <span className="truncate text-[#667085]">{lst.city}</span>
                            </div>
                            <p className="mt-0.5 truncate text-xs font-semibold text-[#172B43]">
                              {lst.title}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono text-xs font-semibold text-[#172B43] tabular-nums">
                              {formatINR(lst.price)}
                            </p>
                            <p className="text-[10px] text-[#667085]">{lst.priceUnit}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchingAuctions.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold text-[#667085]">
                    Official Global E-Auction Catalogues
                  </p>
                  <div className="space-y-0.5">
                    {matchingAuctions.map((lot, idx) => {
                      const flatIdx = matchingCategories.length + matchingListings.length + idx;
                      return (
                        <button
                          key={lot.id}
                          type="button"
                          onClick={() => goToUrl(`/auction/${lot.id}`, lot.title)}
                          className={`flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left ${
                            activeIndex === flatIdx ? 'bg-[#2457C5]/10' : 'hover:bg-[#F5F7FA]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <Gavel className="h-3 w-3 shrink-0 text-[#F29D38]" />
                              <span className="font-mono font-semibold text-[#10243A]">
                                {lot.auctionCode}
                              </span>
                              <span className="text-[#667085]">·</span>
                              <span className="truncate text-[#667085]">{lot.categoryName}</span>
                            </div>
                            <p className="mt-0.5 truncate text-xs font-semibold text-[#172B43]">
                              {lot.title}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono text-xs font-semibold text-[#172B43] tabular-nums">
                              {formatINR(lot.currentBid)}
                            </p>
                            <p className="text-[10px] capitalize text-[#667085]">{lot.status}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 bg-[#F5F7FA] p-2">
                <button
                  type="button"
                  onClick={() => goToUrl(`/marketplace?q=${encodeURIComponent(trimmed)}`, trimmed)}
                  className="flex flex-1 items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold text-[#2457C5] hover:bg-[#2457C5]/10"
                >
                  <span className="truncate">
                    View all results for &ldquo;{trimmed}&rdquo;
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleSavedSearch(trimmed)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                    isSavedCurrent
                      ? 'border-[#2457C5] bg-[#2457C5] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#172B43] hover:border-[#2457C5]'
                  }`}
                >
                  <Bookmark className="h-3 w-3" />
                  <span>{isSavedCurrent ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

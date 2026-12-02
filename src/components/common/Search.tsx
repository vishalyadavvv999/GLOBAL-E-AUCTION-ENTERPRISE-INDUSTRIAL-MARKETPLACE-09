import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FolderOpen, Gavel, Search as SearchIcon, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatINR } from '../../utils/formatters';

export interface SearchProps {
  variant?: 'navbar' | 'mobile';
  onNavigate?: () => void;
}

type SearchResultEntry =
  | { type: 'category'; id: string; slug: string; name: string; lotCount: number }
  | {
      type: 'auction';
      id: string;
      auctionCode: string;
      title: string;
      categoryName: string;
      location: string;
      currentBid: number;
      status: string;
    };

export const Search: React.FC<SearchProps> = ({
  variant = 'navbar',
  onNavigate,
}) => {
  const { categories, searchQuery, setSearchQuery, searchAuctions } = useMarketplace();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = searchQuery.trim();

  const matchingCategories = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return categories
      .filter(
        (cat) =>
          cat.name.toLowerCase().includes(q) ||
          cat.slug.toLowerCase().includes(q) ||
          cat.hsnChapter.toLowerCase().includes(q) ||
          cat.featuredSubcategories.some((s) => s.toLowerCase().includes(q))
      )
      .slice(0, 4);
  }, [categories, trimmed]);

  const matchingAuctions = useMemo(() => {
    if (!trimmed) return [];
    return searchAuctions(trimmed).slice(0, 6);
  }, [searchAuctions, trimmed]);

  const flatResults: SearchResultEntry[] = useMemo(() => {
    const entries: SearchResultEntry[] = [];
    for (const cat of matchingCategories) {
      entries.push({
        type: 'category',
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        lotCount: cat.lotCount,
      });
    }
    for (const lot of matchingAuctions) {
      entries.push({
        type: 'auction',
        id: lot.id,
        auctionCode: lot.auctionCode,
        title: lot.title,
        categoryName: lot.categoryName,
        location: lot.location,
        currentBid: lot.currentBid,
        status: lot.status,
      });
    }
    return entries;
  }, [matchingCategories, matchingAuctions]);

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
    if (variant !== 'navbar') return;
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, [variant]);

  const goToUrl = (url: string) => {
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
        goToUrl(`/marketplace?category=${encodeURIComponent(selected.slug)}`);
      } else {
        goToUrl(`/auction/${selected.id}`);
      }
      return;
    }

    if (trimmed) {
      goToUrl(`/marketplace?q=${encodeURIComponent(trimmed)}`);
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

  return (
    <div
      ref={containerRef}
      className={`relative ${variant === 'mobile' ? 'w-full' : 'w-56 xl:w-72'}`}
    >
      <form onSubmit={handleSubmit} role="search" aria-label="Global auction search">
        <div className="relative flex items-center">
          <SearchIcon className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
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
            placeholder="Search title, category, or ID..."
            aria-label="Search auctions by title, category, or item ID"
            aria-expanded={open && Boolean(trimmed)}
            aria-autocomplete="list"
            className="h-9 w-full rounded-md border border-slate-300 bg-[#F8FAFC] pl-9 pr-8 text-xs text-[#0F172A] placeholder:text-slate-400 transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="absolute right-2.5 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            variant === 'navbar' && (
              <kbd className="pointer-events-none absolute right-2 hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline-block">
                ⌘K
              </kbd>
            )
          )}
        </div>
      </form>

      {/* Instant Search Results Dropdown */}
      {open && trimmed && (
        <div
          className={`absolute z-50 mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl ${
            variant === 'mobile' ? 'left-0 right-0' : 'right-0 w-[420px] max-w-[92vw]'
          }`}
        >
          {flatResults.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-xs font-medium text-slate-700">
                No lots or categories match &ldquo;{trimmed}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => goToUrl(`/marketplace?q=${encodeURIComponent(trimmed)}`)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                <span>Search full marketplace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
              {/* Categories Section */}
              {matchingCategories.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">
                    Categories
                  </p>
                  <div className="space-y-0.5">
                    {matchingCategories.map((cat, idx) => {
                      const isActive = activeIndex === idx;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            goToUrl(`/marketplace?category=${encodeURIComponent(cat.slug)}`)
                          }
                          className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                            isActive
                              ? 'bg-blue-50 text-[#2563EB]'
                              : 'text-[#0F172A] hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate font-medium">
                            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                            <span className="truncate">{cat.name}</span>
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                            {cat.lotCount} lots
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Auctions Section */}
              {matchingAuctions.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">
                    Auction Lots (Title, Category &amp; ID)
                  </p>
                  <div className="space-y-0.5">
                    {matchingAuctions.map((lot, idx) => {
                      const flatIdx = matchingCategories.length + idx;
                      const isActive = activeIndex === flatIdx;
                      return (
                        <button
                          key={lot.id}
                          type="button"
                          onClick={() => goToUrl(`/auction/${lot.id}`)}
                          className={`flex w-full items-start justify-between gap-3 rounded-md px-2.5 py-2 text-left transition-colors ${
                            isActive ? 'bg-blue-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <Gavel className="h-3 w-3 shrink-0 text-[#2563EB]" />
                              <span className="font-mono font-semibold text-[#2563EB]">
                                {lot.auctionCode}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span className="truncate text-slate-500">
                                {lot.categoryName}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs font-semibold text-[#0F172A]">
                              {lot.title}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                              {formatINR(lot.currentBid)}
                            </p>
                            <p className="text-[10px] capitalize text-slate-500">
                              {lot.status}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Footer Action */}
              <div className="bg-slate-50 p-2">
                <button
                  type="button"
                  onClick={() => goToUrl(`/marketplace?q=${encodeURIComponent(trimmed)}`)}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-50/70"
                >
                  <span className="truncate">
                    View all results for &ldquo;{trimmed}&rdquo;
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

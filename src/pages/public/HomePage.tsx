import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Gavel,
  Layers,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES, OFFICIAL_AUCTION_SERVICES } from '../../data/categories';
import { HERO_HUB_IMAGE } from '../../data/mockAuctions';
import { authService, VerifiedSellerSummary } from '../../services/authService';
import { AssetVisual } from '../../components/common/AssetVisual';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { DemoBanner } from '../../components/common/DemoBanner';
import { AdminContactCard } from '../../components/common/AdminContactCard';

const PRIORITY_CATEGORY_SLUGS = [
  'machinery',
  'ms-scrap',
  'copper',
  'hms-scrap',
  'aluminium',
  'electrical-items',
  'industrial-equipment',
  'surplus-materials',
];

export const HomePage: React.FC = () => {
  const {
    listings,
    auctions,
    categories,
    activeAdCampaigns,
    trackAdCampaignEvent,
    monetizationSettings,
  } = useMarketplace();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedCat, setSelectedCat] = useState('all');
  const [verifiedSellers, setVerifiedSellers] = useState<VerifiedSellerSummary[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    authService
      .listVerifiedSellers()
      .then((sellers) => {
        if (active) setVerifiedSellers(sellers);
      })
      .catch(() => {
        // Fallback derives from active listings below
      });
    return () => {
      active = false;
    };
  }, []);

  const activeListings = useMemo(() => {
    const nowMs = Date.now();
    return listings.filter(
      (l) =>
        !l.isDeleted &&
        l.status === 'active' &&
        (l.moderationStatus || 'approved') === 'approved' &&
        (!l.expiresAt || Date.parse(l.expiresAt) >= nowMs)
    );
  }, [listings]);

  // Featured Industrial Products (4 distinct featured items)
  const featuredProducts = useMemo(() => {
    const featured = activeListings.filter((l) => l.featured);
    return (featured.length >= 4 ? featured : activeListings).slice(0, 4);
  }, [activeListings]);

  // Recently Added Products (prefer items not already shown in Featured to avoid duplicate rows)
  const recentlyAddedProducts = useMemo(() => {
    const featuredIds = new Set(featuredProducts.map((f) => f.id));
    const sorted = [...activeListings].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const nonFeatured = sorted.filter((l) => !featuredIds.has(l.id));
    return (nonFeatured.length >= 4 ? nonFeatured : sorted).slice(0, 4);
  }, [activeListings, featuredProducts]);

  // Featured Machinery & Equipment
  const machineryListings = useMemo(
    () =>
      activeListings
        .filter((l) => l.listingType === 'machinery' || l.listingType === 'equipment')
        .sort((a, b) => Number(b.featured) - Number(a.featured))
        .slice(0, 4),
    [activeListings]
  );

  // Category grouping: 8 primary visual cards + 8 compact secondary category links
  const primaryCategories = useMemo(() => {
    const map = new Map(categories.map((c) => [c.slug, c]));
    return PRIORITY_CATEGORY_SLUGS.map((slug) => map.get(slug)).filter(
      (c): c is (typeof categories)[number] => Boolean(c)
    );
  }, [categories]);

  const secondaryCategories = useMemo(
    () => categories.filter((c) => !PRIORITY_CATEGORY_SLUGS.includes(c.slug)),
    [categories]
  );

  const auctionSpotlight = useMemo(() => {
    const priorityOrder: Record<string, number> = {
      live: 0,
      upcoming: 1,
      completed: 2,
    };
    return [...auctions]
      .filter((a) => a.status !== 'pending_approval')
      .sort((a, b) => (priorityOrder[a.status] ?? 9) - (priorityOrder[b.status] ?? 9))
      .slice(0, 3);
  }, [auctions]);

  const auctionCounts = useMemo(() => {
    const now = Date.now();
    const valid = auctions.filter((a) => a.status !== 'pending_approval');
    return {
      upcoming: valid.filter((a) => a.status === 'upcoming').length,
      live: valid.filter((a) => a.status === 'live').length,
      closingSoon: valid.filter((a) => {
        const ms = new Date(a.closingDate).getTime() - now;
        return (a.status === 'live' || a.status === 'upcoming') && ms > 0 && ms <= 72 * 3600 * 1000;
      }).length,
      closed: valid.filter((a) => a.status === 'completed').length,
    };
  }, [auctions]);

  const fallbackSellers = useMemo<VerifiedSellerSummary[]>(() => {
    const map = new Map<string, VerifiedSellerSummary>();
    for (const item of activeListings) {
      if (!item.sellerVerified) continue;
      const existing = map.get(item.sellerId);
      if (existing) {
        existing.activeListingsCount += 1;
        if (!existing.categoriesHandled.includes(item.categoryName)) {
          existing.categoriesHandled.push(item.categoryName);
        }
      } else {
        map.set(item.sellerId, {
          id: item.sellerId,
          name: item.sellerName,
          companyName: item.sellerCompany,
          city: item.city,
          state: item.state,
          gstin: 'Verified GSTIN',
          status: 'verified',
          role: 'seller',
          joinedDate: item.createdAt,
          businessType: 'Verified Industrial Supplier',
          yearEstablished: '2016',
          aboutCompany: `Verified supplier listing ${item.categoryName} and industrial assets from ${item.city}.`,
          categoriesHandled: [item.categoryName],
          activeListingsCount: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [activeListings]);

  const displayedSellers = useMemo(
    () => (verifiedSellers.length > 0 ? verifiedSellers : fallbackSellers).slice(0, 4),
    [verifiedSellers, fallbackSellers]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCity !== 'all') params.set('city', selectedCity);
    if (selectedCat !== 'all') params.set('category', selectedCat);
    navigate(`/marketplace?${params.toString()}`);
  };

  return (
    <div className="bg-[#F5F7FA] text-[#172B43]">
      {/* 1. Architectural Enterprise Hero + Elevated Search Bar */}
      <section className="relative overflow-hidden bg-[#10243A] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center rounded-md border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-[#D8E1EC]">
                <span>GLOBAL E-AUCTION PRIVATE LIMITED</span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl">
                India&apos;s Industrial Marketplace for Smarter Business.
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#C8D3E0]">
                Buy and sell CNC machinery, industrial scrap, electrical utilities, and factory
                surplus with zero listing fees during launch — seamlessly paired with regulated
                official E-Auctions.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/marketplace"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2457C5] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D48A8]"
                >
                  <span>Explore Marketplace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/sell-through-global"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#F29D38]/70 bg-[#F29D38]/15 px-5 text-sm font-semibold text-white transition-colors hover:bg-[#F29D38]/25"
                >
                  <Gavel className="h-4 w-4 text-[#F29D38]" />
                  <span>Sell Through Global E-Auction</span>
                </Link>
                <Link
                  to="/post-ad"
                  className="inline-flex h-11 items-center justify-center gap-1.5 px-3 text-sm font-semibold text-[#C8D3E0] transition-colors hover:text-white"
                >
                  <PlusCircle className="h-4 w-4 text-[#F29D38]" />
                  <span>Post Free Ad</span>
                </Link>
              </div>
            </div>

            {/* Right Clean Framed Industrial Photography */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-white/15 bg-[#183350] shadow-2xl">
                <img
                  src={HERO_HUB_IMAGE}
                  alt="Modern Indian CNC machining and industrial steel coil warehouse"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Large Multi-Field Marketplace Search Bar */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-10 grid grid-cols-1 gap-2 rounded-xl border border-[#E5EAF0] bg-white p-2.5 shadow-xl md:grid-cols-12"
          >
            <div className="flex items-center gap-2 border-b border-[#E5EAF0] px-3 md:col-span-3 md:border-b-0 md:border-r">
              <MapPin className="h-4 w-4 shrink-0 text-[#2457C5]" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Filter by city"
                className="h-11 w-full bg-transparent text-sm font-semibold text-[#172B43] focus:outline-none"
              >
                <option value="all">All India Locations</option>
                {INDUSTRIAL_HUB_CITIES.map((item) => (
                  <option key={item.city} value={item.city}>
                    {item.city}, {item.state}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 border-b border-[#E5EAF0] px-3 md:col-span-3 md:border-b-0 md:border-r">
              <Layers className="h-4 w-4 shrink-0 text-[#2457C5]" />
              <select
                value={selectedCat}
                onChange={(e) => setSelectedCat(e.target.value)}
                aria-label="Select industrial category"
                className="h-11 w-full bg-transparent text-sm font-semibold text-[#172B43] focus:outline-none"
              >
                <option value="all">All {categories.length} Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 px-3 md:col-span-4">
              <Search className="h-4 w-4 shrink-0 text-[#667085]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search CNC machinery, copper scrap, suppliers..."
                className="h-11 w-full bg-transparent text-sm text-[#172B43] placeholder:text-[#667085] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2457C5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1D48A8] md:col-span-2"
            >
              <span>Search</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Compact Metrics Strip */}
      <section className="border-b border-[#E5EAF0] bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-[#E5EAF0] sm:grid-cols-4 sm:divide-y-0">
          <div className="px-5 py-4 sm:px-6">
            <p className="text-xs font-medium text-[#667085]">Free Marketplace Launch</p>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
              ₹0 Listing Fee
            </p>
          </div>
          <div className="px-5 py-4 sm:px-6">
            <p className="text-xs font-medium text-[#667085]">Active Trade Ads</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#172B43] tabular-nums">
              {activeListings.length} Verified Products
            </p>
          </div>
          <div className="px-5 py-4 sm:px-6">
            <p className="text-xs font-medium text-[#667085]">Industrial Categories</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#172B43] tabular-nums">
              {categories.length} Verticals
            </p>
          </div>
          <div className="px-5 py-4 sm:px-6">
            <p className="text-xs font-medium text-[#667085]">Official E-Auction Lots</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#2457C5] tabular-nums">
              {auctions.filter((a) => a.status !== 'pending_approval').length} Active Catalogues
            </p>
          </div>
        </div>
      </section>

      {/* 2. Popular Industrial Categories (Image-Based Cards) */}
      <section className="border-b border-[#E5EAF0] bg-[#F5F7FA] py-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <DemoBanner className="mb-8" />

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#172B43]">
                Popular Industrial Categories
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                Explore high-demand ferrous &amp; non-ferrous scrap, precision machinery, and plant utilities.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/marketplace?type=scrap"
                className="text-xs font-semibold text-[#172B43] hover:text-[#2457C5] whitespace-nowrap"
              >
                Industrial Scrap →
              </Link>
              <Link
                to="/marketplace?type=machinery"
                className="text-xs font-semibold text-[#172B43] hover:text-[#2457C5] whitespace-nowrap"
              >
                Machinery &amp; CNC →
              </Link>
              <Link
                to="/categories"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
              >
                <span>Browse All {categories.length} Categories</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {primaryCategories.map((cat) => {
              const count = activeListings.filter((l) => l.categorySlug === cat.slug).length;
              return (
                <Link
                  key={cat.id}
                  to={`/marketplace?category=${cat.slug}`}
                  className="group overflow-hidden rounded-xl border border-[#E5EAF0] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2457C5]/50 hover:shadow-md"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E5EAF0] bg-[#F5F7FA]">
                    <AssetVisual
                      imageUrl={cat.imageUrl}
                      title={cat.name}
                      motif={cat.motif}
                      auctionCode={`HSN ${cat.hsnChapter}`}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-[#172B43] group-hover:text-[#2457C5]">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-[#667085]">
                        HSN {cat.hsnChapter}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-[#F5F7FA] px-2.5 py-1 font-mono text-xs font-bold text-[#2457C5] tabular-nums">
                      {count} {count === 1 ? 'ad' : 'ads'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Remaining 8 Categories + Location Clusters */}
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E5EAF0] bg-white p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#172B43]">
                  More Industrial Verticals
                </h3>
                <Link to="/categories" className="text-xs font-semibold text-[#2457C5] hover:underline">
                  All {categories.length} →
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {secondaryCategories.map((cat) => {
                  const count = activeListings.filter((l) => l.categorySlug === cat.slug).length;
                  return (
                    <Link
                      key={cat.id}
                      to={`/marketplace?category=${cat.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:bg-white hover:text-[#2457C5]"
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[10.5px] text-[#667085]">({count})</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5EAF0] bg-white p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#172B43]">
                  <MapPin className="h-4 w-4 text-[#2457C5]" />
                  <span>Industrial Clusters</span>
                </h3>
                <Link to="/marketplace" className="text-xs font-semibold text-[#2457C5] hover:underline">
                  All Cities →
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {INDUSTRIAL_HUB_CITIES.map((item) => {
                  const cityCount = activeListings.filter((l) =>
                    l.city.toLowerCase().includes(item.city.toLowerCase())
                  ).length;
                  return (
                    <Link
                      key={item.city}
                      to={`/marketplace?city=${encodeURIComponent(item.city)}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1.5 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:bg-white hover:text-[#2457C5]"
                    >
                      <span>{item.city}</span>
                      {cityCount > 0 && (
                        <span className="font-mono text-[10.5px] text-[#667085]">({cityCount})</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Industrial Products */}
      <section className="border-b border-[#E5EAF0] bg-white py-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#172B43]">
                Featured Industrial Products
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                High-demand machinery, verified non-ferrous metals, and power utilities ready for direct inquiry.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
            >
              <span>View All {activeListings.length} Listings</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Recently Added Products */}
      <section className="border-b border-[#E5EAF0] bg-[#F5F7FA] py-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#172B43]">
                Recently Added Products
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                Latest verified scrap arisings and industrial assets posted directly by factories across India.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/post-ad"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5] whitespace-nowrap"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Post Ad Free</span>
              </Link>
              <Link
                to="/marketplace?sort=newest"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
              >
                <span>Browse Latest</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyAddedProducts.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Featured Machinery & Equipment */}
      <section className="border-b border-[#E5EAF0] bg-white py-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5EAF0] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                <Wrench className="h-3.5 w-3.5" />
                <span>Plant &amp; Production Machinery</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#172B43]">
                Featured Machinery &amp; Equipment
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                Operational CNC turning centers, 500T hydraulic presses, air compressors, and power transformers.
              </p>
            </div>
            <Link
              to="/marketplace?category=machinery"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
            >
              <span>Explore All Machinery</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {machineryListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Verified Business Sellers */}
      <section className="border-b border-[#E5EAF0] bg-[#F5F7FA] py-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#172B43]">
                Verified Business Sellers
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                GST-checked manufacturers, machinery dealers, and authorized scrap yards active on GLOBAL E-AUCTION.
              </p>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
            >
              <span>Register Your Business Free</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {displayedSellers.map((seller) => (
              <article
                key={seller.id}
                className="flex flex-col justify-between rounded-xl border border-[#E5EAF0] bg-white p-5 transition-all hover:border-[#2457C5]/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] text-[#10243A]">
                      <Building2 className="h-5 w-5 text-[#2457C5]" />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {!monetizationSettings.freeLaunchPhase && seller.isFeaturedProfile && (
                        <span className="rounded-md bg-[#10243A] px-2 py-0.5 text-[10px] font-bold uppercase text-[#F29D38]">
                          Featured
                        </span>
                      )}
                      {seller.status === 'verified' && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3.5 font-display text-base font-bold text-[#172B43] line-clamp-2">
                    {seller.companyName}
                  </h3>
                  <p className="mt-1 text-xs text-[#667085]">
                    {seller.businessType} · Est. {seller.yearEstablished}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-[#667085]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {seller.city}, {seller.state}
                    </span>
                  </div>

                  <p className="mt-2 font-mono text-[11px] text-[#667085]">
                    GSTIN: {seller.gstin}
                  </p>

                  {seller.categoriesHandled.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {seller.categoriesHandled.slice(0, 3).map((cat) => (
                        <span
                          key={cat}
                          className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2 py-0.5 text-[11px] font-medium text-[#172B43]"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E5EAF0] pt-3.5">
                  <span className="font-mono text-xs font-bold text-[#172B43] tabular-nums">
                    {seller.activeListingsCount}{' '}
                    {seller.activeListingsCount === 1 ? 'Active Ad' : 'Active Ads'}
                  </span>
                  <Link
                    to={`/seller/${seller.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline"
                  >
                    <span>View Profile</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {!monetizationSettings.freeLaunchPhase && activeAdCampaigns.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeAdCampaigns.slice(0, 2).map((ad) => (
                <Link
                  key={ad.id}
                  to={ad.targetUrl || '/marketplace'}
                  onClick={() => trackAdCampaignEvent(ad.id, 'click')}
                  className="flex flex-col justify-between rounded-xl border border-[#2457C5]/25 bg-white p-5 shadow-2xs transition-all hover:border-[#2457C5] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2457C5]">
                        Sponsored Corporate Partner · {ad.companyName}
                      </span>
                      <span className="font-mono text-[10px] text-[#667085]">{ad.campaignCode}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[#10243A]">
                      {ad.headline}
                    </h3>
                    {ad.subheadline && (
                      <p className="mt-1 text-xs text-[#667085]">{ad.subheadline}</p>
                    )}
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#2457C5]">
                    View Partner Catalogue <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. Official Upcoming & Live E-Auctions (Visually Distinct Navy Band) */}
      <section className="border-b border-[#E5EAF0] bg-[#10243A] py-16 text-white">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-7 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F29D38]">
                <Gavel className="h-4 w-4" />
                <span>Official Regulated E-Auctions</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Upcoming &amp; Official Corporate E-Auctions
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#C8D3E0]">
                Strictly separate from the free marketplace. Forward (FA), Reverse (RA), Rank,
                and Bank SARFAESI auctions governed by verified Pre-Bid EMD and official STC.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                to="/auctions?tab=upcoming"
                className="rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#2457C5] hover:bg-[#2457C5]"
              >
                Upcoming ({auctionCounts.upcoming})
              </Link>
              <Link
                to="/auctions?tab=live"
                className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25"
              >
                Live ({auctionCounts.live})
              </Link>
              <Link
                to="/auctions?tab=closing_soon"
                className="rounded-lg border border-[#F29D38]/40 bg-[#F29D38]/15 px-3.5 py-2 text-xs font-semibold text-[#F29D38] transition-colors hover:bg-[#F29D38]/25"
              >
                Closing Soon ({auctionCounts.closingSoon})
              </Link>
              <Link
                to="/auctions?tab=closed"
                className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#C8D3E0] transition-colors hover:bg-white/10"
              >
                Closed ({auctionCounts.closed})
              </Link>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {auctionSpotlight.map((lot) => (
              <AuctionCard key={lot.id} lot={lot} />
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OFFICIAL_AUCTION_SERVICES.slice(0, 4).map((svc) => (
              <Link
                key={svc.id}
                to={svc.targetRoute}
                className="rounded-xl border border-white/15 bg-[#183350] p-4 transition-colors hover:border-[#F29D38]/60 hover:bg-[#1E3D5E]"
              >
                <p className="font-mono text-[11px] font-bold text-[#F29D38]">{svc.code}</p>
                <p className="mt-1 font-display text-sm font-bold text-white">{svc.title}</p>
                <p className="mt-1 text-xs text-[#C8D3E0] line-clamp-2">{svc.subtitle}</p>
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
            <div className="flex items-center gap-2 text-xs text-[#C8D3E0]">
              <ShieldCheck className="h-4 w-4 text-[#F29D38]" />
              <span>
                All official auction lots include verifiable EMD schedules, HSN/GST slabs, and STC terms.
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/auctions"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8]"
              >
                <span>Open Official E-Auctions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/services"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/25 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              >
                <span>All Enterprise Services</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Why Choose Global E-Auction */}
      <section className="border-b border-[#E5EAF0] bg-white py-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#172B43]">
              Why Choose GLOBAL E-AUCTION
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              Purpose-built architecture combining open free classifieds with regulated institutional asset liquidation.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: CheckCircle2,
                title: '100% Free Launch Trade',
                desc: 'Post industrial scrap, machinery, and surplus listings with zero fees or brokerage commissions.',
                to: '/post-ad',
                cta: 'Post Free Ad',
              },
              {
                icon: Gavel,
                title: 'Sell Through Global E-Auction',
                desc: 'Have bulk plant assets or high-value scrap? Submit an auction mandate for our team to manage end-to-end.',
                to: '/sell-through-global',
                cta: 'Submit Asset Lead',
              },
              {
                icon: FileSpreadsheet,
                title: 'Bulk Excel Inventory Upload',
                desc: 'Upload dozens of surplus SKUs, scrap arisings, or plant assets from an .xlsx sheet in minutes.',
                to: '/bulk-upload',
                cta: 'Open Bulk Uploader',
              },
              {
                icon: ShieldCheck,
                title: 'Inspection & Logistics Support',
                desc: 'Request pre-dispatch material inspection, weighbridge coordination, and pan-India industrial transport.',
                to: '/logistics-inspection',
                cta: 'Request Logistics',
              },
            ].map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="group flex flex-col justify-between rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-5 transition-colors hover:border-[#2457C5]/50 hover:bg-white"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#10243A] text-white">
                    <item.icon className="h-5 w-5 text-[#F29D38]" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#172B43] group-hover:text-[#2457C5]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#667085]">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#2457C5]">
                  {item.cta} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Company Introduction & Direct Contact Desk */}
      <section className="bg-[#F5F7FA] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl border border-[#E5EAF0] bg-white p-7 lg:col-span-7">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                  <Award className="h-4 w-4" />
                  <span>GLOBAL E-AUCTION PRIVATE LIMITED</span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#172B43] sm:text-3xl">
                  Built for India&apos;s Manufacturing, Recycling &amp; Liquidation Ecosystem
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#667085]">
                  Operating across India&apos;s major manufacturing clusters — Pune, Ahmedabad,
                  Mumbai, Chennai, Bengaluru, Faridabad, Ludhiana, and Howrah — GLOBAL E-AUCTION
                  PRIVATE LIMITED unites zero-fee B2B classifieds with corporate E-Auction, E-SCM,
                  and E-Procurement infrastructure.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    'Zero-fee Buy & Sell marketplace for buyers and sellers',
                    'Dedicated FA / RA / Rank auction bidding & EMD workflows',
                    'CPCB / SPCB compliant scrap & e-waste trade readiness',
                    'Direct Call, WhatsApp, and Email desk support',
                  ].map((point) => (
                    <div
                      key={point}
                      className="flex items-start gap-2.5 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3 text-xs font-semibold text-[#172B43]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2457C5]" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E5EAF0] pt-5">
                <Link
                  to="/contact"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#10243A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5]"
                >
                  <span>Visit Contact Us Page</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E5EAF0] bg-white px-4 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5]"
                >
                  <span>Company Profile</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <AdminContactCard
                variant="compact"
                sourcePage="Homepage"
                heading="Speak With GLOBAL E-AUCTION Desk"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

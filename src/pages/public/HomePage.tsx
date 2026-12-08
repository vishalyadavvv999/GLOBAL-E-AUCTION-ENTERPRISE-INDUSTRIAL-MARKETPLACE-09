import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Gavel,
  Layers,
  MapPin,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES, OFFICIAL_AUCTION_SERVICES } from '../../data/categories';
import { HERO_HUB_IMAGE, HERO_PLANT_IMAGE } from '../../data/mockAuctions';
import { authService, VerifiedSellerSummary } from '../../services/authService';
import { AssetVisual } from '../../components/common/AssetVisual';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { AdminContactCard } from '../../components/common/AdminContactCard';
import { formatINR } from '../../utils/formatters';

const PRIMARY_SECTOR_SLUGS = [
  'machinery',
  'ms-scrap',
  'copper',
  'hms-scrap',
  'aluminium',
  'electrical-items',
];

const SCRAP_YARD_IMAGE = '/src/assets/images/scrap_metal_yard_aerial_1796746741263.jpg';
const WORKSHOP_VMC_IMAGE = '/src/assets/images/cnc_vmc_machining_center_1796747360684.jpg';

type ShowcaseTab = 'featured' | 'scrap' | 'machinery' | 'recent';

export const HomePage: React.FC = () => {
  const {
    listings,
    auctions,
    categories,
    activeAdCampaigns,
    trackAdCampaignEvent,
    monetizationSettings,
    contactInfo,
  } = useMarketplace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedCat, setSelectedCat] = useState('all');
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('featured');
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
        // Fallback derives verified suppliers strictly from verified active listings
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

  const showcaseProducts = useMemo(() => {
    if (showcaseTab === 'scrap') {
      return activeListings
        .filter((l) => l.listingType === 'scrap')
        .sort((a, b) => Number(b.featured) - Number(a.featured))
        .slice(0, 4);
    }
    if (showcaseTab === 'machinery') {
      return activeListings
        .filter((l) => l.listingType === 'machinery' || l.listingType === 'equipment')
        .sort((a, b) => Number(b.featured) - Number(a.featured))
        .slice(0, 4);
    }
    if (showcaseTab === 'recent') {
      return [...activeListings]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 4);
    }
    const featured = activeListings.filter((l) => l.featured);
    return (featured.length >= 4 ? featured : activeListings).slice(0, 4);
  }, [activeListings, showcaseTab]);

  const scrapDeskListings = useMemo(
    () =>
      activeListings
        .filter((l) => l.listingType === 'scrap')
        .sort((a, b) => Number(b.featured) - Number(a.featured))
        .slice(0, 5),
    [activeListings]
  );

  const primarySectors = useMemo(() => {
    const map = new Map(categories.map((c) => [c.slug, c]));
    return PRIMARY_SECTOR_SLUGS.map((slug) => map.get(slug)).filter(
      (c): c is (typeof categories)[number] => Boolean(c)
    );
  }, [categories]);

  const secondarySectors = useMemo(
    () => categories.filter((c) => !PRIMARY_SECTOR_SLUGS.includes(c.slug)),
    [categories]
  );

  const validAuctions = useMemo(
    () => auctions.filter((a) => a.status !== 'pending_approval'),
    [auctions]
  );

  const auctionSpotlight = useMemo(() => {
    const priorityOrder: Record<string, number> = {
      live: 0,
      upcoming: 1,
      completed: 2,
    };
    return [...validAuctions]
      .sort((a, b) => (priorityOrder[a.status] ?? 9) - (priorityOrder[b.status] ?? 9))
      .slice(0, 3);
  }, [validAuctions]);

  const auctionCounts = useMemo(() => {
    const now = Date.now();
    return {
      upcoming: validAuctions.filter((a) => a.status === 'upcoming').length,
      live: validAuctions.filter((a) => a.status === 'live').length,
      closingSoon: validAuctions.filter((a) => {
        const ms = new Date(a.closingDate).getTime() - now;
        return (a.status === 'live' || a.status === 'upcoming') && ms > 0 && ms <= 72 * 3600 * 1000;
      }).length,
      closed: validAuctions.filter((a) => a.status === 'completed').length,
    };
  }, [validAuctions]);

  const fallbackVerifiedSellers = useMemo<VerifiedSellerSummary[]>(() => {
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

  const displayedSellers = useMemo(() => {
    const source = verifiedSellers.length > 0 ? verifiedSellers : fallbackVerifiedSellers;
    return source.filter((s) => s.status === 'verified').slice(0, 4);
  }, [verifiedSellers, fallbackVerifiedSellers]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCity !== 'all') params.set('city', selectedCity);
    if (selectedCat !== 'all') params.set('category', selectedCat);
    navigate(`/marketplace?${params.toString()}`);
  };

  const showcaseTabs: { id: ShowcaseTab; label: string }[] = [
    { id: 'featured', label: 'Featured Lots' },
    { id: 'scrap', label: 'Scrap & Metals' },
    { id: 'machinery', label: 'CNC & Machinery' },
    { id: 'recent', label: 'Recently Added' },
  ];

  return (
    <div className="bg-white text-[#172B43]">
      {/* 1. Full-Bleed Architectural Factory Hero + Search Dock */}
      <section className="relative overflow-hidden bg-[#10243A] text-white">
        <img
          src={HERO_HUB_IMAGE}
          alt="Modern industrial manufacturing plant floor with overhead gantry crane and CNC machining centers"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#10243A]/95 via-[#10243A]/82 to-[#10243A]/35"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#10243A]/90 via-transparent to-[#10243A]/30"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pb-14 lg:pt-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#F29D38]">
              GLOBAL E-MARKETPLACE · Operated by Global E-Auction Pvt. Ltd.
            </p>

            <h1 className="mt-3 font-display text-[clamp(2.2rem,4vw,3.45rem)] font-extrabold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              India&apos;s Industrial Marketplace for Smarter Trade
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#D8E2EC] sm:text-[17px]">
              Direct B2B sourcing and plant asset disposal across {categories.length} industrial
              verticals — combining zero-fee launch classifieds on GLOBAL E-MARKETPLACE with audited
              Forward, Reverse, and SARFAESI e-auctions.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/marketplace"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#2457C5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1D48A8] whitespace-nowrap"
              >
                <span>Browse Marketplace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/post-ad"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/35 bg-[#10243A]/65 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/15 whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4 text-[#F29D38]" />
                <span>Post Free Product Ad</span>
              </Link>
              <Link
                to="/auctions"
                className="inline-flex h-11 items-center gap-2 px-3 text-sm font-semibold text-white transition-colors hover:text-[#F29D38] whitespace-nowrap"
              >
                <Gavel className="h-4 w-4 text-[#F29D38]" />
                <span>Official E-Auctions</span>
              </Link>
            </div>
          </div>

          {/* Flush Architectural Procurement Search Dock */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-12 grid grid-cols-1 gap-2 rounded-md border border-[#E5EAF0] bg-white p-2 shadow-xl md:grid-cols-12"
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
                placeholder="Search CNC lathes, copper scrap, transformers, cities..."
                className="h-11 w-full bg-transparent text-sm text-[#172B43] placeholder:text-[#667085] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded bg-[#2457C5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1D48A8] md:col-span-2 whitespace-nowrap"
            >
              <span>Search</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Live Marketplace Fact Strip */}
      <section className="border-b border-[#E5EAF0] bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-[#E5EAF0] sm:grid-cols-4 sm:divide-y-0">
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#667085]">Launch Listing Fee</p>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
              {monetizationSettings.freeLaunchPhase ? '₹0 Free Launch' : 'Active Plans'}
            </p>
          </div>
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#667085]">Active Verified Products</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#10243A] tabular-nums">
              {activeListings.length} Listings
            </p>
          </div>
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#667085]">Industrial Categories</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#10243A] tabular-nums">
              {categories.length} Verticals
            </p>
          </div>
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#667085]">Official E-Auction Lots</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#2457C5] tabular-nums">
              {validAuctions.length} Catalogues
            </p>
          </div>
        </div>
      </section>

      {/* 2. Asymmetric Industrial Sectors Directory */}
      <section className="border-b border-[#E5EAF0] bg-white py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5EAF0] pb-5">
            <div>
              <p className="text-sm font-semibold text-[#2457C5]">Industrial Sectors</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#10243A] sm:text-3xl">
                Browse by Material, Machinery &amp; Asset Class
              </h2>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
            >
              <span>View All {categories.length} Categories</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            {/* Editorial Warehouse Feature Photo */}
            <Link
              to="/categories"
              className="group relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-md border border-[#E5EAF0] bg-[#10243A] lg:col-span-5"
            >
              <img
                src={HERO_PLANT_IMAGE}
                alt="Industrial cold-rolled steel coils and warehouse operations"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#10243A]/95 via-[#10243A]/50 to-transparent"
                aria-hidden="true"
              />
              <div className="relative z-10 p-6 sm:p-7">
                <p className="text-xs font-semibold text-[#F29D38]">
                  Pan-India B2B Directory
                </p>
                <h3 className="mt-1.5 font-display text-xl font-bold text-white sm:text-2xl">
                  Direct Plant, Scrap &amp; Electrical Sourcing
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#D8E2EC]">
                  Inspect HSN-tagged listings across ferrous and non-ferrous scrap, precision CNC
                  machines, switchgear, and unused plant surplus.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-white group-hover:text-[#F29D38]">
                  <span>Open Full Category Directory</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            {/* 6 Clean Photographic Primary Verticals */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:col-span-7">
              {primarySectors.map((cat) => {
                const count = activeListings.filter((l) => l.categorySlug === cat.slug).length;
                return (
                  <Link
                    key={cat.id}
                    to={`/marketplace?category=${cat.slug}`}
                    className="group flex flex-col overflow-hidden rounded-md border border-[#E5EAF0] bg-white transition-colors hover:border-[#2457C5]"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E5EAF0] bg-[#F5F7FA]">
                      <AssetVisual
                        imageUrl={cat.imageUrl}
                        title={cat.name}
                        motif={cat.motif}
                        auctionCode={`HSN ${cat.hsnChapter}`}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="flex flex-1 items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[#10243A] group-hover:text-[#2457C5]">
                          {cat.name}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#667085]">
                          HSN {cat.hsnChapter}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-[#2457C5] tabular-nums">
                        {count}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Borderless Hairline Index for Additional Sectors & Regional Clusters */}
          <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#E5EAF0] pt-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3 className="font-display text-sm font-bold text-[#10243A]">
                  Additional Industrial Verticals
                </h3>
                <Link to="/categories" className="text-xs font-semibold text-[#2457C5] hover:underline">
                  Full Directory →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3 md:grid-cols-4">
                {secondarySectors.map((cat) => {
                  const count = activeListings.filter((l) => l.categorySlug === cat.slug).length;
                  return (
                    <Link
                      key={cat.id}
                      to={`/marketplace?category=${cat.slug}`}
                      className="flex items-center justify-between gap-2 border-b border-[#E5EAF0]/70 py-2 text-xs font-medium text-[#172B43] transition-colors hover:text-[#2457C5]"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="font-mono text-[11px] text-[#667085] tabular-nums">
                        {count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 lg:border-l lg:border-[#E5EAF0] lg:pl-8">
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3 className="font-display text-sm font-bold text-[#10243A]">
                  Regional Supply Hubs
                </h3>
                <Link to="/marketplace" className="text-xs font-semibold text-[#2457C5] hover:underline">
                  All Cities →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                {INDUSTRIAL_HUB_CITIES.map((item) => {
                  const cityCount = activeListings.filter((l) =>
                    l.city.toLowerCase().includes(item.city.toLowerCase())
                  ).length;
                  return (
                    <Link
                      key={item.city}
                      to={`/marketplace?city=${encodeURIComponent(item.city)}`}
                      className="flex items-center justify-between gap-2 border-b border-[#E5EAF0]/70 py-2 text-xs font-medium text-[#172B43] transition-colors hover:text-[#2457C5]"
                    >
                      <span className="truncate">{item.city}</span>
                      <span className="font-mono text-[11px] text-[#667085] tabular-nums">
                        {cityCount}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Tabbed Marketplace Collection + Scrap & Metal Exchange Split */}
      <section className="border-b border-[#E5EAF0] bg-[#F5F7FA] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5EAF0] pb-5 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#2457C5]">Verified Marketplace Lots</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#10243A] sm:text-3xl">
                Featured Equipment, Metals &amp; Surplus Stock
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex flex-wrap rounded-md border border-[#E5EAF0] bg-white p-1"
                role="tablist"
                aria-label="Filter showcased marketplace products"
              >
                {showcaseTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={showcaseTab === tab.id}
                    onClick={() => setShowcaseTab(tab.id)}
                    className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      showcaseTab === tab.id
                        ? 'bg-[#10243A] text-white'
                        : 'text-[#667085] hover:text-[#10243A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
              >
                <span>All {activeListings.length} Products</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {showcaseProducts.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>

          {/* Contrasting Editorial Scrap & Metal Trading Ledger */}
          <div className="mt-14 grid grid-cols-1 items-stretch gap-8 border-t border-[#E5EAF0] pt-12 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <div className="aspect-[16/10] w-full overflow-hidden rounded-md border border-[#E5EAF0] bg-[#10243A]">
                  <img
                    src={SCRAP_YARD_IMAGE}
                    alt="Aerial view of organized ferrous and copper industrial scrap yard with overhead crane"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-5 text-sm font-semibold text-[#2457C5]">
                  Ferrous &amp; Non-Ferrous Exchange
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#10243A]">
                  Scrap &amp; Metal Trading Desk
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                  Source direct mill and foundry scrap arisings — CRCA bundles, HMS-1/2 structural
                  steel, Millberry copper, galvanized zinc sheets, SS 316L offcuts, and 6063
                  aluminium.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  to="/marketplace?type=scrap"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#10243A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5] whitespace-nowrap"
                >
                  <span>Browse All Scrap Lots</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/post-ad"
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5EAF0] bg-white px-4 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
                >
                  <span>List Factory Scrap Free</span>
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-md border border-[#E5EAF0] bg-white lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[#E5EAF0] bg-[#F5F7FA]/60 px-5 py-3.5">
                <span className="font-display text-sm font-bold text-[#10243A]">
                  Active Scrap &amp; Metal Arisings
                </span>
                <span className="text-xs font-medium text-[#667085]">
                  Direct Seller Contact · Zero Commission
                </span>
              </div>
              <div className="divide-y divide-[#E5EAF0]">
                {scrapDeskListings.map((item) => {
                  const hasPrice = typeof item.price === 'number' && item.price > 0;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#F5F7FA]/60 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <Link
                          to={`/listing/${item.id}`}
                          className="h-16 w-24 shrink-0 overflow-hidden rounded border border-[#E5EAF0] bg-[#F5F7FA]"
                        >
                          <AssetVisual
                            imageUrl={item.images[0]}
                            title={item.title}
                            motif={item.visualMotif}
                            auctionCode={item.listingCode}
                            className="h-full w-full"
                          />
                        </Link>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-[#667085]">
                            <span className="font-semibold text-[#2457C5]">{item.categoryName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.city}, {item.state}</span>
                          </div>
                          <Link
                            to={`/listing/${item.id}`}
                            className="mt-0.5 block truncate font-display text-sm font-bold text-[#10243A] hover:text-[#2457C5]"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#667085] tabular-nums">
                            Available: {item.quantity} {item.unit} · {item.sellerCompany}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="font-mono text-sm font-bold text-[#10243A] tabular-nums">
                            {hasPrice ? formatINR(item.price) : 'Price on Request'}
                          </p>
                          <p className="text-[11px] text-[#667085]">{item.priceUnit}</p>
                        </div>
                        <Link
                          to={`/listing/${item.id}#inquiry`}
                          className="inline-flex h-8 items-center gap-1.5 rounded bg-[#2457C5] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8] whitespace-nowrap"
                        >
                          <MessageSquare className="h-3 w-3" />
                          <span>Enquire</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Official Regulated E-Auctions Showcase */}
      <section className="border-b border-[#1D3652] bg-[#10243A] py-16 text-white">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-7 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F29D38]">
                <Gavel className="h-4 w-4" />
                <span>Official Enterprise E-Auctions</span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Scheduled Corporate &amp; Bank E-Auctions
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#C8D3E0]">
                Operated separately from free classifieds — Forward (FA), Reverse (RA), Rank, and
                Bank SARFAESI auctions governed by Pre-Bid EMD and Special Terms &amp; Conditions.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                to="/auctions?tab=upcoming"
                className="rounded border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#2457C5] hover:bg-[#2457C5] whitespace-nowrap"
              >
                Upcoming ({auctionCounts.upcoming})
              </Link>
              <Link
                to="/auctions?tab=live"
                className="rounded border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25 whitespace-nowrap"
              >
                Live ({auctionCounts.live})
              </Link>
              <Link
                to="/auctions?tab=closing_soon"
                className="rounded border border-[#F29D38]/40 bg-[#F29D38]/15 px-3 py-2 text-xs font-semibold text-[#F29D38] transition-colors hover:bg-[#F29D38]/25 whitespace-nowrap"
              >
                Closing Soon ({auctionCounts.closingSoon})
              </Link>
              <Link
                to="/auctions?tab=closed"
                className="rounded border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#C8D3E0] transition-colors hover:bg-white/10 whitespace-nowrap"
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

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
            <div className="flex items-center gap-2 text-xs text-[#C8D3E0]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#F29D38]" />
              <span>
                Every official lot carries published EMD schedules, HSN/GST slabs, and inspection
                timelines.
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/auctions"
                className="inline-flex h-10 items-center gap-2 rounded bg-[#2457C5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8] whitespace-nowrap"
              >
                <span>Open Official E-Auctions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/sell-through-global"
                className="inline-flex h-10 items-center gap-2 rounded border border-white/25 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <span>Mandate an Auction</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Enterprise Capabilities & Verified Industrial Suppliers */}
      <section className="border-b border-[#E5EAF0] bg-white py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            {/* Editorial Workshop Photography + Overview */}
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-md border border-[#E5EAF0] bg-[#10243A]">
                <img
                  src={WORKSHOP_VMC_IMAGE}
                  alt="Indian precision automotive workshop operating a VMC CNC machining center"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-5 text-sm font-semibold text-[#2457C5]">
                Enterprise Capabilities
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#10243A]">
                Industrial Liquidation, E-SCM &amp; Procurement Suite
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#667085]">
                Structured asset disposal, bulk Excel inventory ingestion, inspection &amp; logistics
                coordination, and statutory e-tendering operated by Global E-Auction Pvt. Ltd.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/services"
                  className="inline-flex h-10 items-center gap-2 rounded bg-[#10243A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5] whitespace-nowrap"
                >
                  <span>Explore All 7 Enterprise Modules</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/logistics-inspection"
                  className="inline-flex h-10 items-center gap-2 rounded border border-[#E5EAF0] bg-white px-4 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
                >
                  <span>Inspection &amp; Logistics</span>
                </Link>
              </div>
            </div>

            {/* Clean Hairline-Divided Numbered Capabilities */}
            <div className="lg:col-span-7">
              <div className="divide-y divide-[#E5EAF0] border-t border-b border-[#E5EAF0]">
                {OFFICIAL_AUCTION_SERVICES.slice(0, 4).map((svc, idx) => (
                  <Link
                    key={svc.id}
                    to={svc.targetRoute}
                    className="group flex items-start justify-between gap-4 px-2 py-5 transition-colors hover:bg-[#F5F7FA]/70"
                  >
                    <div className="flex items-start gap-4">
                      <span className="font-mono text-sm font-bold text-[#2457C5] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold text-[#10243A] group-hover:text-[#2457C5]">
                          {svc.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                          {svc.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#667085] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2457C5]" />
                  </Link>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Link to="/bulk-upload" className="group block border-l border-[#E5EAF0] pl-4">
                  <p className="text-sm font-bold text-[#10243A] group-hover:text-[#2457C5]">
                    Bulk Excel Inventory Upload
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    Publish multi-line plant SKUs or factory scrap arisings via structured .xlsx
                    templates.
                  </p>
                </Link>
                <Link to="/logistics-inspection" className="group block border-l border-[#E5EAF0] pl-4">
                  <p className="text-sm font-bold text-[#10243A] group-hover:text-[#2457C5]">
                    Weighment &amp; Valuation Support
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    Third-party technical inspection, weighbridge verification, and industrial
                    freight across India.
                  </p>
                </Link>
              </div>
            </div>
          </div>

          {/* Verified Industrial Suppliers (Strictly status === 'verified') */}
          {displayedSellers.length > 0 && (
            <div className="mt-14 border-t border-[#E5EAF0] pt-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#2457C5]">KYC &amp; GST Checked</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#10243A]">
                    Verified Industrial Suppliers
                  </h3>
                </div>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline whitespace-nowrap"
                >
                  <span>Verify Your Company</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {displayedSellers.map((seller) => (
                  <article
                    key={seller.id}
                    className="flex flex-col justify-between rounded-md border border-[#E5EAF0] bg-[#F5F7FA]/45 p-5 transition-colors hover:border-[#2457C5]/50 hover:bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-emerald-700">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Verified Supplier</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#667085]">
                          Est. {seller.yearEstablished}
                        </span>
                      </div>

                      <h4 className="mt-2.5 font-display text-base font-bold text-[#10243A] line-clamp-2">
                        {seller.companyName}
                      </h4>
                      <p className="mt-1 text-xs text-[#667085]">
                        {seller.city}, {seller.state} · GSTIN: {seller.gstin}
                      </p>

                      {seller.categoriesHandled.length > 0 && (
                        <p className="mt-3 border-t border-[#E5EAF0] pt-2.5 text-xs text-[#172B43] line-clamp-2">
                          {seller.categoriesHandled.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E5EAF0] pt-3">
                      <span className="font-mono text-xs font-semibold text-[#172B43] tabular-nums">
                        {seller.activeListingsCount}{' '}
                        {seller.activeListingsCount === 1 ? 'Active Ad' : 'Active Ads'}
                      </span>
                      <Link
                        to={`/seller/${seller.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#2457C5] hover:underline"
                      >
                        <span>Storefront</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {!monetizationSettings.freeLaunchPhase && activeAdCampaigns.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeAdCampaigns.slice(0, 2).map((ad) => (
                <Link
                  key={ad.id}
                  to={ad.targetUrl || '/marketplace'}
                  onClick={() => trackAdCampaignEvent(ad.id, 'click')}
                  className="flex flex-col justify-between rounded-md border border-[#2457C5]/30 bg-white p-5 transition-colors hover:border-[#2457C5]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#2457C5]">
                        Corporate Partner · {ad.companyName}
                      </span>
                      <span className="font-mono text-[11px] text-[#667085]">{ad.campaignCode}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[#10243A]">
                      {ad.headline}
                    </h3>
                    {ad.subheadline && (
                      <p className="mt-1 text-xs text-[#667085]">{ad.subheadline}</p>
                    )}
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#2457C5]">
                    Inspect Catalogue <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. New Delhi Registered Office & Direct Inquiry Desk */}
      <section className="bg-[#F5F7FA] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-semibold text-[#2457C5]">
                Global E-Auction Pvt. Ltd. · Official Corporate Desk
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#10243A] sm:text-3xl">
                Serving India&apos;s Industrial &amp; Recycling Ecosystem
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#667085]">
                Headquartered in New Delhi with active liquidation coverage across Pune, Ahmedabad,
                Mumbai, Chennai, Bengaluru, Faridabad, Ludhiana, and Howrah — uniting direct B2B
                trade with institutional auction governance.
              </p>

              <div className="mt-6 border-t border-b border-[#E5EAF0] py-5">
                <p className="text-xs font-semibold text-[#10243A]">Registered Office Address</p>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#172B43]">
                  {contactInfo.address}
                </p>
                <p className="mt-2 text-xs text-[#667085]">
                  Official Website:{' '}
                  <a
                    href="https://www.globaleauctions.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#2457C5] hover:underline"
                  >
                    https://www.globaleauctions.in
                  </a>
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  className="inline-flex h-10 items-center gap-2 rounded bg-[#10243A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5] whitespace-nowrap"
                >
                  <span>Contact Us &amp; Office Location</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex h-10 items-center gap-2 rounded border border-[#E5EAF0] bg-white px-4 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
                >
                  <span>Company Profile</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <AdminContactCard
                variant="compact"
                sourcePage="Homepage"
                heading="Speak With GLOBAL E-MARKETPLACE Desk"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

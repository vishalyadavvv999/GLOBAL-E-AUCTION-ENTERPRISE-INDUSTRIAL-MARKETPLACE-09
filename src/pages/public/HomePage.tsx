import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Gavel,
  MessageSquare,
  PlusCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useAuth } from '../../context/AuthContext';
import { INDUSTRIAL_HUB_CITIES, OFFICIAL_AUCTION_SERVICES } from '../../data/categories';
import { authService, VerifiedSellerSummary } from '../../services/authService';
import { AssetVisual } from '../../components/common/AssetVisual';
import { HeroCarousel } from '../../components/home/HeroCarousel';
import { ScrollReveal } from '../../components/common/MotionPrimitives';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { AdminContactCard } from '../../components/common/AdminContactCard';
import { formatINR } from '../../utils/formatters';

const FEATURED_CATEGORY_SLUGS = [
  'machinery',
  'cnc-machines',
  'electrical-items',
  'ms-scrap',
  'hms-scrap',
  'copper',
  'aluminium',
  'plastic',
  'cable-scrap',
  'construction-equipment',
  'surplus-materials',
  'used-equipment',
];

const SCRAP_YARD_IMAGE = '/src/assets/images/scrap_metal_yard_aerial_1796746741263.jpg';
const WORKSHOP_VMC_IMAGE = '/src/assets/images/cnc_vmc_machining_center_1796747360684.jpg';
const ENTERPRISE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type ShowcaseTab = 'featured' | 'trending' | 'recent';

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const {
    listings,
    auctions,
    categories,
    activeAdCampaigns,
    trackAdCampaignEvent,
    monetizationSettings,
    contactInfo,
    submitBusinessInquiry,
  } = useMarketplace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedCat, setSelectedCat] = useState('all');
  const [activeShowcaseTab, setActiveShowcaseTab] = useState<ShowcaseTab>('featured');
  const [verifiedSellers, setVerifiedSellers] = useState<VerifiedSellerSummary[]>([]);
  const prefersReducedMotion = useReducedMotion();

  // Buyer Enquiry Section State (real POST /api/business-inquiries)
  const [enqName, setEnqName] = useState(user?.name || '');
  const [enqCompany, setEnqCompany] = useState(user?.companyName || '');
  const [enqPhone, setEnqPhone] = useState(user?.phone || '');
  const [enqEmail, setEnqEmail] = useState(user?.email || '');
  const [enqMaterial, setEnqMaterial] = useState('');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqError, setEnqError] = useState('');
  const [enqSuccessCode, setEnqSuccessCode] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      setEnqName((prev) => prev || user.name || '');
      setEnqCompany((prev) => prev || user.companyName || '');
      setEnqPhone((prev) => prev || user.phone || '');
      setEnqEmail((prev) => prev || user.email || '');
    }
  }, [user]);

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

  const featuredCategories = useMemo(() => {
    const map = new Map(categories.map((c) => [c.slug, c]));
    return FEATURED_CATEGORY_SLUGS.map((slug) => map.get(slug)).filter(
      (c): c is (typeof categories)[number] => Boolean(c)
    );
  }, [categories]);

  const remainingCategories = useMemo(
    () => categories.filter((c) => !FEATURED_CATEGORY_SLUGS.includes(c.slug)),
    [categories]
  );

  // Featured Products
  const featuredProducts = useMemo(() => {
    const featured = activeListings.filter((l) => l.featured || l.isSponsored || l.boostedUntil);
    return (featured.length >= 4 ? featured : activeListings).slice(0, 4);
  }, [activeListings]);

  // Trending Industrial Products
  const trendingProducts = useMemo(() => {
    const featuredIds = new Set(featuredProducts.map((l) => l.id));
    const sortedByViews = [...activeListings].sort(
      (a, b) => (b.views || 0) - (a.views || 0) || Number(b.featured) - Number(a.featured)
    );
    const nonDuplicate = sortedByViews.filter((l) => !featuredIds.has(l.id));
    return (nonDuplicate.length >= 4 ? nonDuplicate : sortedByViews).slice(0, 4);
  }, [activeListings, featuredProducts]);

  // Recently Added Products
  const recentlyAddedProducts = useMemo(() => {
    return [...activeListings]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 4);
  }, [activeListings]);

  const displayedShowcaseProducts =
    activeShowcaseTab === 'trending'
      ? trendingProducts
      : activeShowcaseTab === 'recent'
      ? recentlyAddedProducts
      : featuredProducts;

  // Featured Machinery & Plant Equipment
  const machineryProducts = useMemo(() => {
    return activeListings
      .filter((l) => l.listingType === 'machinery' || l.listingType === 'equipment')
      .sort((a, b) => Number(b.featured) - Number(a.featured) || (b.views || 0) - (a.views || 0))
      .slice(0, 4);
  }, [activeListings]);

  // Scrap & Surplus Materials
  const scrapAndSurplusListings = useMemo(() => {
    return activeListings
      .filter((l) => l.listingType === 'scrap' || l.listingType === 'surplus')
      .sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) || Date.parse(b.createdAt) - Date.parse(a.createdAt)
      )
      .slice(0, 6);
  }, [activeListings]);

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
        return (
          (a.status === 'live' || a.status === 'upcoming') &&
          ms > 0 &&
          ms <= 72 * 3600 * 1000
        );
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

  const handleBuyerEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnqError('');
    setEnqSuccessCode('');

    const cleanName = enqName.trim();
    const cleanCompany = enqCompany.trim();
    const cleanPhone = enqPhone.trim();
    const cleanEmail = enqEmail.trim();
    const cleanMaterial = enqMaterial.trim();
    const cleanMessage = enqMessage.trim();

    if (
      !cleanName ||
      !cleanCompany ||
      !cleanPhone ||
      !cleanEmail ||
      !cleanMaterial ||
      !cleanMessage
    ) {
      setEnqError('Please fill in all required buyer and requirement details.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEnqError('Please enter a valid corporate or contact email address.');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 10) {
      setEnqError('Please enter a valid 10-digit phone or WhatsApp number.');
      return;
    }

    setEnqSubmitting(true);
    try {
      const created = await submitBusinessInquiry({
        name: cleanName,
        companyName: cleanCompany,
        phone: cleanPhone,
        email: cleanEmail,
        interestedMaterial: cleanMaterial,
        inquiryMessage: cleanMessage,
        sourcePage: 'Homepage Buyer Enquiry Desk',
      });
      setEnqSuccessCode(created.id);
      setEnqMaterial('');
      setEnqMessage('');
    } catch (err) {
      setEnqError(
        err instanceof Error
          ? err.message
          : 'Unable to submit enquiry right now. Please try again.'
      );
    } finally {
      setEnqSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F4F6F9] text-[#0F172A]">
      {/* 1. 5-Slide Industrial Hero Carousel + Procurement Search Dock */}
      <HeroCarousel
        categories={categories}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        selectedCity={selectedCity}
        onSelectedCityChange={setSelectedCity}
        selectedCat={selectedCat}
        onSelectedCatChange={setSelectedCat}
        onSearchSubmit={handleHeroSearch}
      />

      {/* 2. Platform Credibility & Volume Strip */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-[#E2E8F0] sm:grid-cols-4 sm:divide-y-0">
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#64748B]">Listing Policy</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#1E4FD6] tabular-nums">
              {monetizationSettings.freeLaunchPhase ? '₹0 Free Launch' : 'Active Plans'}
            </p>
          </div>
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#64748B]">Active Verified Products</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#0F233C] tabular-nums">
              {activeListings.length} Products
            </p>
          </div>
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#64748B]">Industrial Categories</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#0F233C] tabular-nums">
              {categories.length} Verticals
            </p>
          </div>
          <div className="px-5 py-4 sm:px-8">
            <p className="text-xs font-medium text-[#64748B]">Official E-Auction Lots</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#0F233C] tabular-nums">
              {validAuctions.length} Catalogues
            </p>
          </div>
        </div>
      </section>

      {/* 3. Shop by Industrial Category */}
      <section className="border-b border-[#E2E8F0] bg-white py-14">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#1E4FD6]">
                Industrial Sectors
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F233C] sm:text-3xl">
                Shop by Material, Machinery &amp; Asset Category
              </h2>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4FD6] hover:underline whitespace-nowrap"
            >
              <span>View All {categories.length} Categories</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {featuredCategories.map((cat) => {
              const count = activeListings.filter((l) => l.categorySlug === cat.slug).length;
              return (
                <Link
                  key={cat.id}
                  to={`/marketplace?category=${cat.slug}`}
                  className="group flex flex-col overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,35,60,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/50 hover:shadow-[0_12px_24px_-12px_rgba(15,35,60,0.14)]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <AssetVisual
                      imageUrl={cat.imageUrl}
                      title={cat.name}
                      motif={cat.motif}
                      auctionCode={`HSN ${cat.hsnChapter}`}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <p className="font-display text-[13px] font-bold leading-snug text-[#0F233C] transition-colors group-hover:text-[#1E4FD6] line-clamp-1">
                      {cat.name}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-mono text-[#64748B]">
                        HSN {cat.hsnChapter}
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-[#1E4FD6] tabular-nums">
                        {count} {count === 1 ? 'ad' : 'ads'}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Hairline Index for Additional Verticals & Regional Hubs */}
          <div className="mt-9 grid grid-cols-1 gap-8 border-t border-[#E2E8F0] pt-7 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3 className="font-display text-sm font-bold text-[#0F233C]">
                  Additional Industrial Verticals
                </h3>
                <Link
                  to="/categories"
                  className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                >
                  Full Directory →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3 md:grid-cols-4">
                {remainingCategories.map((cat) => {
                  const count = activeListings.filter((l) => l.categorySlug === cat.slug).length;
                  return (
                    <Link
                      key={cat.id}
                      to={`/marketplace?category=${cat.slug}`}
                      className="flex items-center justify-between gap-2 border-b border-[#E2E8F0]/70 py-2 text-xs font-medium text-[#334155] transition-colors hover:text-[#1E4FD6]"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 lg:border-l lg:border-[#E2E8F0] lg:pl-8">
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3 className="font-display text-sm font-bold text-[#0F233C]">
                  Regional Supply Hubs
                </h3>
                <Link
                  to="/marketplace"
                  className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                >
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
                      className="flex items-center justify-between gap-2 border-b border-[#E2E8F0]/70 py-2 text-xs font-medium text-[#334155] transition-colors hover:text-[#1E4FD6]"
                    >
                      <span className="truncate">{item.city}</span>
                      <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {cityCount}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 4. Curated Marketplace Inventory (Featured · Trending · Recently Added) */}
      <section className="border-b border-[#E2E8F0] bg-[#F4F6F9] py-14">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#1E4FD6]">
                Direct B2B Procurement
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F233C] sm:text-3xl">
                Industrial Product Catalogue
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Segmented Collection Switcher */}
              <div
                role="tablist"
                aria-label="Filter product collection"
                className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white p-1 shadow-[0_1px_2px_rgba(15,35,60,0.03)]"
              >
                {(
                  [
                    { id: 'featured', label: 'Featured' },
                    { id: 'trending', label: 'Trending' },
                    { id: 'recent', label: 'Recently Added' },
                  ] as const
                ).map((tab) => {
                  const isActive = activeShowcaseTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveShowcaseTab(tab.id)}
                      className={`relative rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                        isActive ? 'text-white' : 'text-[#64748B] hover:text-[#0F233C]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'home-showcase-tab'}
                          transition={{ duration: 0.2, ease: ENTERPRISE_EASE }}
                          className="absolute inset-0 rounded-md bg-[#0F233C]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4">
                <Link
                  to="/post-ad"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F233C] hover:text-[#1E4FD6] whitespace-nowrap"
                >
                  <PlusCircle className="h-3.5 w-3.5 text-[#1E4FD6]" />
                  <span>Post Free Ad</span>
                </Link>
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4FD6] hover:underline whitespace-nowrap"
                >
                  <span>Explore All {activeListings.length} Products</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {displayedShowcaseProducts.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* 5. Featured Machinery & Heavy Equipment */}
      <section className="border-b border-[#E2E8F0] bg-white py-14 lg:py-16">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
            {/* Editorial Machinery Highlight Panel */}
            <div className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#17304F] bg-[#0F233C] text-white shadow-sm lg:col-span-4">
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/10">
                <img
                  src={WORKSHOP_VMC_IMAGE}
                  alt="Indian precision automotive workshop operating a VMC CNC machining center"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0F233C] via-[#0F233C]/20 to-transparent"
                  aria-hidden="true"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#93C5FD]">
                    Machinery &amp; Plant Assets
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
                    Featured Machinery &amp; CNC Equipment
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                    Pre-owned and unused CNC turning centers, VMC mills, lathes, compressors,
                    transformers, and construction equipment ready for physical inspection.
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
                    <Link
                      to="/marketplace?category=cnc-machines"
                      className="rounded-md border border-white/15 bg-white/5 px-3 py-2 font-semibold text-[#E2E8F0] transition-colors hover:border-[#60A5FA] hover:text-white"
                    >
                      CNC Machines →
                    </Link>
                    <Link
                      to="/marketplace?category=lathe-machines"
                      className="rounded-md border border-white/15 bg-white/5 px-3 py-2 font-semibold text-[#E2E8F0] transition-colors hover:border-[#60A5FA] hover:text-white"
                    >
                      Lathe Machines →
                    </Link>
                    <Link
                      to="/marketplace?category=electrical-items"
                      className="rounded-md border border-white/15 bg-white/5 px-3 py-2 font-semibold text-[#E2E8F0] transition-colors hover:border-[#60A5FA] hover:text-white"
                    >
                      Electrical Gear →
                    </Link>
                    <Link
                      to="/marketplace?category=construction-equipment"
                      className="rounded-md border border-white/15 bg-white/5 px-3 py-2 font-semibold text-[#E2E8F0] transition-colors hover:border-[#60A5FA] hover:text-white"
                    >
                      Construction →
                    </Link>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-white/15 pt-4">
                  <Link
                    to="/marketplace?type=machinery"
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1941B3] whitespace-nowrap"
                  >
                    <span>Browse All Machinery</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/logistics-inspection"
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-white/25 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
                  >
                    Inspection
                  </Link>
                </div>
              </div>
            </div>

            {/* Live Machinery Cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
              {machineryProducts.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 6. Scrap & Surplus Materials Exchange */}
      <section className="border-b border-[#E2E8F0] bg-[#F4F6F9] py-14 lg:py-16">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#0F233C] shadow-sm">
                  <img
                    src={SCRAP_YARD_IMAGE}
                    alt="Aerial view of organized ferrous, copper, and surplus industrial yard"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-5 text-xs font-semibold tracking-wide text-[#1E4FD6]">
                  Ferrous, Non-Ferrous &amp; Plant Inventory
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F233C] sm:text-3xl">
                  Scrap &amp; Surplus Materials Desk
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                  Direct mill scrap arisings and unused factory surplus — CRCA bundles, HMS-1/2
                  steel, Millberry copper, 6063 aluminium, HDPE polymer scrap, and OEM bearings/valves.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link
                  to="/marketplace?type=scrap"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0F233C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E4FD6] whitespace-nowrap"
                >
                  <span>Browse Scrap Lots</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/marketplace?type=surplus"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#0F233C] transition-colors hover:border-[#2563EB] hover:text-[#1E4FD6] whitespace-nowrap"
                >
                  <span>Factory Surplus</span>
                </Link>
                <Link
                  to="/post-ad"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1E4FD6]/40 bg-white px-4 text-xs font-semibold text-[#1E4FD6] transition-colors hover:bg-[#EFF6FF] whitespace-nowrap"
                >
                  <span>List Material Free</span>
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,35,60,0.04)] lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
                <span className="font-display text-sm font-bold text-[#0F233C]">
                  Active Scrap &amp; Surplus Materials
                </span>
                <span className="text-xs font-medium text-[#64748B]">
                  Direct Seller Contact · Verified Suppliers
                </span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {scrapAndSurplusListings.map((item) => {
                  const hasPrice = typeof item.price === 'number' && item.price > 0;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors duration-150 hover:bg-[#F8FAFC] sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <Link
                          to={`/listing/${item.id}`}
                          className="h-16 w-24 shrink-0 overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F4F6F9]"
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
                          <div className="flex items-center gap-2 text-xs text-[#64748B]">
                            <span className="font-semibold text-[#1E4FD6]">
                              {item.categoryName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {item.city}, {item.state}
                            </span>
                          </div>
                          <Link
                            to={`/listing/${item.id}`}
                            className="mt-0.5 block truncate font-display text-sm font-bold text-[#0F233C] transition-colors hover:text-[#1E4FD6]"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                            Qty: {item.quantity} {item.unit} · {item.sellerCompany}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="font-mono text-sm font-bold text-[#0F233C] tabular-nums">
                            {hasPrice ? formatINR(item.price) : 'Price on Request'}
                          </p>
                          <p className="text-[11px] text-[#64748B]">{item.priceUnit}</p>
                        </div>
                        <Link
                          to={`/listing/${item.id}#inquiry`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#1E4FD6] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1941B3] whitespace-nowrap"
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
        </ScrollReveal>
      </section>

      {/* 7. Official Regulated E-Auctions Showcase (Strictly Separate from Marketplace) */}
      <section className="border-b border-[#17304F] bg-[#0F233C] py-14 lg:py-16 text-white">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-7 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#93C5FD]">
                <Gavel className="h-4 w-4" />
                <span>Official Enterprise E-Auctions</span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Scheduled Corporate &amp; Bank E-Auctions
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                Operated separately from normal marketplace buying and selling — Forward (FA),
                Reverse (RA), Rank, and Bank SARFAESI auctions governed by Pre-Bid EMD and Special
                Terms &amp; Conditions.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                to="/auctions?tab=upcoming"
                className="rounded-md border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#60A5FA] hover:bg-[#1E4FD6] whitespace-nowrap"
              >
                Upcoming ({auctionCounts.upcoming})
              </Link>
              <Link
                to="/auctions?tab=live"
                className="rounded-md border border-[#60A5FA]/40 bg-[#1E4FD6]/30 px-3 py-2 text-xs font-semibold text-[#DBEAFE] transition-colors hover:bg-[#1E4FD6]/50 whitespace-nowrap"
              >
                Live ({auctionCounts.live})
              </Link>
              <Link
                to="/auctions?tab=closing_soon"
                className="rounded-md border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-[#E2E8F0] transition-colors hover:border-[#60A5FA] hover:bg-white/10 whitespace-nowrap"
              >
                Closing Soon ({auctionCounts.closingSoon})
              </Link>
              <Link
                to="/auctions?tab=closed"
                className="rounded-md border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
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
            <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#93C5FD]" />
              <span>
                Every official auction lot carries published EMD schedules, HSN/GST slabs, and
                inspection timelines.
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/auctions"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1941B3] whitespace-nowrap"
              >
                <span>Open Official E-Auctions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/sell-through-global"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/25 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <span>Mandate an Auction</span>
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 8. Verified Industrial Suppliers & Enterprise Capabilities */}
      <section className="border-b border-[#E2E8F0] bg-white py-14 lg:py-16">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          {displayedSellers.length > 0 && (
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#1E4FD6]">
                    GST &amp; KYC Screened Network
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F233C] sm:text-3xl">
                    Verified Industrial Suppliers
                  </h2>
                </div>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4FD6] hover:underline whitespace-nowrap"
                >
                  <span>Verify Your Company</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {displayedSellers.map((seller) => (
                  <article
                    key={seller.id}
                    className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/45 hover:bg-white hover:shadow-[0_12px_26px_-12px_rgba(15,35,60,0.12)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#1E4FD6]">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Verified Business</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          Est. {seller.yearEstablished}
                        </span>
                      </div>

                      <h3 className="mt-2.5 font-display text-base font-bold text-[#0F233C] line-clamp-2">
                        {seller.companyName}
                      </h3>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {seller.city}, {seller.state} · GSTIN: {seller.gstin}
                      </p>
                      <p className="mt-2 text-xs font-medium text-[#334155] line-clamp-2">
                        {seller.businessType}
                      </p>

                      {seller.categoriesHandled.length > 0 && (
                        <p className="mt-3 border-t border-[#E2E8F0] pt-2.5 text-xs text-[#64748B] line-clamp-2">
                          {seller.categoriesHandled.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                      <span className="font-mono text-xs font-semibold text-[#0F233C] tabular-nums">
                        {seller.activeListingsCount}{' '}
                        {seller.activeListingsCount === 1 ? 'Active Product' : 'Active Products'}
                      </span>
                      <Link
                        to={`/seller/${seller.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#1E4FD6] hover:underline"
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

          {/* Clean Numbered Enterprise Modules Summary */}
          <div className="mt-14 border-t border-[#E2E8F0] pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#1E4FD6]">
                  Integrated Procurement &amp; Disposal
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#0F233C]">
                  Enterprise Solutions by Global E-Auction Pvt. Ltd.
                </h2>
              </div>
              <Link
                to="/services"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4FD6] hover:underline whitespace-nowrap"
              >
                <span>All 7 Enterprise Services</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              {OFFICIAL_AUCTION_SERVICES.slice(0, 4).map((svc, idx) => (
                <Link
                  key={svc.id}
                  to={svc.targetRoute}
                  className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,35,60,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/45 hover:shadow-[0_12px_24px_-12px_rgba(15,35,60,0.12)]"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-[#1E4FD6] tabular-nums">
                      {String(idx + 1).padStart(2, '0')} · {svc.code}
                    </span>
                    <h3 className="mt-2 font-display text-base font-bold text-[#0F233C] transition-colors group-hover:text-[#1E4FD6]">
                      {svc.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] line-clamp-3">
                      {svc.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#1E4FD6]">
                    <span>{svc.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {!monetizationSettings.freeLaunchPhase && activeAdCampaigns.length > 0 && (
            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeAdCampaigns.slice(0, 2).map((ad) => (
                <Link
                  key={ad.id}
                  to={ad.targetUrl || '/marketplace'}
                  onClick={() => trackAdCampaignEvent(ad.id, 'click')}
                  className="flex flex-col justify-between rounded-lg border border-[#2563EB]/30 bg-white p-5 transition-colors hover:border-[#2563EB]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1E4FD6]">
                        Corporate Partner · {ad.companyName}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {ad.campaignCode}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[#0F233C]">
                      {ad.headline}
                    </h3>
                    {ad.subheadline && (
                      <p className="mt-1 text-xs text-[#64748B]">{ad.subheadline}</p>
                    )}
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1E4FD6]">
                    Inspect Catalogue <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </ScrollReveal>
      </section>

      {/* 9. Interactive Buyer Enquiry Desk & Corporate Registered Office */}
      <section className="bg-[#F4F6F9] py-14 lg:py-16">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Buyer Sourcing Enquiry Form (Real Backend Integration) */}
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_rgba(15,35,60,0.04)] sm:p-8 lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-[#1E4FD6]">
                Buyer Enquiry Desk
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F233C]">
                Submit an Industrial Material or Machinery Requirement
              </h2>
              <p className="mt-2 text-sm text-[#64748B]">
                Tell us what machinery, metal scrap, electrical hardware, or surplus stock your
                plant needs. Our verified supplier network and trade desk respond directly.
              </p>

              {enqSuccessCode && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="font-bold">Buyer Requirement Submitted ({enqSuccessCode})</p>
                    <p className="mt-0.5 text-emerald-800">
                      Your sourcing enquiry has been logged with Global E-Marketplace Desk. Verified
                      sellers and our team will contact you shortly.
                    </p>
                  </div>
                </div>
              )}

              {enqError && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
                >
                  {enqError}
                </div>
              )}

              <form onSubmit={handleBuyerEnquirySubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F233C]">
                      Contact Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={enqName}
                      onChange={(e) => setEnqName(e.target.value)}
                      placeholder="e.g. Rajesh Sharma"
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F233C]">
                      Company Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={enqCompany}
                      onChange={(e) => setEnqCompany(e.target.value)}
                      placeholder="e.g. Bharat Precision Works Pvt. Ltd."
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F233C]">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={enqPhone}
                      onChange={(e) => setEnqPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F233C]">
                      Business Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={enqEmail}
                      onChange={(e) => setEnqEmail(e.target.value)}
                      placeholder="procurement@company.in"
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F233C]">
                    Required Product / Material Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={enqMaterial}
                    onChange={(e) => setEnqMaterial(e.target.value)}
                    placeholder="e.g. 25 MT CRCA Steel Scrap Bundles or Mazak CNC Turning Center"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F233C]">
                    Quantity, Specifications &amp; Delivery Location *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={enqMessage}
                    onChange={(e) => setEnqMessage(e.target.value)}
                    placeholder="Specify required tonnage/units, technical specs, target delivery city, and timeline..."
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#64748B]">
                    Direct B2B sourcing · Zero platform brokerage during launch
                  </span>
                  <button
                    type="submit"
                    disabled={enqSubmitting}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1E4FD6] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1941B3] disabled:opacity-60 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{enqSubmitting ? 'Submitting...' : 'Submit Buyer Enquiry'}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Registered Corporate Office & Official Contact Card */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_rgba(15,35,60,0.04)]">
                <p className="text-xs font-semibold tracking-wide text-[#1E4FD6]">
                  Global E-Auction Pvt. Ltd.
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#0F233C]">
                  Serving India&apos;s Industrial &amp; Recycling Ecosystem
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                  Headquartered in New Delhi with operational sourcing and liquidation coverage across
                  Pune, Ahmedabad, Mumbai, Chennai, Bengaluru, Faridabad, Ludhiana, and Howrah.
                </p>

                <div className="mt-4 border-t border-[#E2E8F0] pt-4">
                  <p className="text-xs font-semibold text-[#0F233C]">Registered Office</p>
                  <p className="mt-1 text-sm text-[#334155]">{contactInfo.address}</p>
                  <p className="mt-2 text-xs text-[#64748B]">
                    Official Website:{' '}
                    <a
                      href="https://www.globaleauctions.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#1E4FD6] hover:underline"
                    >
                      https://www.globaleauctions.in
                    </a>
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link
                    to="/contact"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F233C] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E4FD6]"
                  >
                    <span>Contact Desk</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/about"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#0F233C] transition-colors hover:border-[#2563EB] hover:text-[#1E4FD6]"
                  >
                    <span>Company Profile</span>
                  </Link>
                </div>
              </div>

              <AdminContactCard
                variant="compact"
                sourcePage="Homepage"
                heading="Speak With GLOBAL E-MARKETPLACE Desk"
              />
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
};

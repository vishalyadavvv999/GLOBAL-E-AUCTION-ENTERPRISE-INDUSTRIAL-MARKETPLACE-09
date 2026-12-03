import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Gavel,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES, OFFICIAL_AUCTION_SERVICES } from '../../data/categories';
import { HERO_PLANT_IMAGE } from '../../data/mockAuctions';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { DemoBanner } from '../../components/common/DemoBanner';
import { AdminContactCard } from '../../components/common/AdminContactCard';
import { formatDateTime } from '../../utils/formatters';

export const HomePage: React.FC = () => {
  const { listings, auctions, categories } = useMarketplace();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedCat, setSelectedCat] = useState('all');
  const navigate = useNavigate();

  const activeListings = useMemo(
    () => listings.filter((l) => l.status === 'active'),
    [listings]
  );

  const featuredListings = useMemo(
    () => activeListings.filter((l) => l.featured).slice(0, 4),
    [activeListings]
  );

  const latestListings = useMemo(
    () =>
      [...activeListings]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 8),
    [activeListings]
  );

  const scheduledAuctions = useMemo(
    () => auctions.filter((a) => a.status === 'upcoming' || a.status === 'live').slice(0, 3),
    [auctions]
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
    <div className="bg-[#F8FAFC]">
      {/* OLX-Style Enterprise Hero & Large Multi-Field Search */}
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        <img
          src={HERO_PLANT_IMAGE}
          alt="Heavy industrial plant and machinery marketplace"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[#0F172A]/90 to-[#0F172A]/60" />

        <div className="relative mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-4xl">
            <p className="text-xs font-semibold tracking-wider text-blue-300">
              GLOBAL E-AUCTION PRIVATE LIMITED · globaleauctions.in
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              Buy &amp; Sell Industrial Machinery, Scrap &amp; Factory Surplus — 100% Free
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
              List products with photos, search verified suppliers across India by city and
              category, and contact sellers directly with zero listing fees or commissions.
              Plus official GLOBAL E-AUCTION managed tender &amp; auction events.
            </p>

            {/* OLX-Style Large Search Bar: Location + Category + Keyword */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 grid grid-cols-1 gap-2 rounded-lg border border-slate-700 bg-white p-2 shadow-xl md:grid-cols-12"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 px-3 md:col-span-3 md:border-b-0 md:border-r">
                <MapPin className="h-4 w-4 shrink-0 text-[#2563EB]" />
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  aria-label="Filter by city"
                  className="h-11 w-full bg-transparent text-sm font-medium text-[#0F172A] focus:outline-none"
                >
                  <option value="all">All India Cities</option>
                  {INDUSTRIAL_HUB_CITIES.map((item) => (
                    <option key={item.city} value={item.city}>
                      {item.city}, {item.state}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 border-b border-slate-200 px-3 md:col-span-3 md:border-b-0 md:border-r">
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  aria-label="Select category"
                  className="h-11 w-full bg-transparent text-sm font-medium text-[#0F172A] focus:outline-none"
                >
                  <option value="all">All 16 Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 px-3 md:col-span-4">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find CNC machines, copper scrap, MS, batteries..."
                  className="h-11 w-full bg-transparent text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 md:col-span-2"
              >
                <span>Search</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <Link
                to="/post-ad"
                className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-slate-100"
              >
                <PlusCircle className="h-4 w-4 text-[#2563EB]" />
                <span>Post Free Product Ad (₹0 Fee)</span>
              </Link>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1.5 font-medium text-white hover:text-blue-300"
              >
                <span>Browse {activeListings.length} Free Listings</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="text-slate-600" aria-hidden="true">
                |
              </span>
              <Link
                to="/auctions"
                className="font-medium text-blue-300 hover:text-white"
              >
                Official GLOBAL E-AUCTION Services →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Free Launch Value Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-slate-200 sm:grid-cols-4 sm:divide-y-0">
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-slate-500">Marketplace Launch Fee</p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
              ₹0 (100% Free)
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-slate-500">Active Buy &amp; Sell Ads</p>
            <p className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
              {activeListings.length} Products
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-slate-500">Industrial Verticals</p>
            <p className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
              {categories.length} Categories
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-slate-500">Direct Buyer Inquiries</p>
            <p className="mt-1 font-display text-base font-bold text-[#0F172A]">
              Zero Commission Trade
            </p>
          </div>
        </div>
      </section>

      {/* 16 Categories Quick Browse Grid (OLX-Style Category Strip) */}
      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8">
        <DemoBanner className="mb-8 rounded-md" />

        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              Browse Industrial Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              16 high-demand scrap, metal, machinery, and industrial surplus categories.
            </p>
          </div>
          <Link
            to="/categories"
            className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            View All 16 Categories →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((cat) => {
            const count = activeListings.filter((l) => l.categorySlug === cat.slug).length;
            return (
              <Link
                key={cat.id}
                to={`/marketplace?category=${cat.slug}`}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5 transition-all hover:border-[#2563EB] hover:shadow-sm"
              >
                <span className="font-mono text-[10px] text-slate-400">
                  HSN {cat.hsnChapter.slice(0, 2)}xx
                </span>
                <span className="mt-2 font-display text-xs font-bold text-[#0F172A] line-clamp-2">
                  {cat.name}
                </span>
                <span className="mt-2 font-mono text-[11px] font-semibold text-[#2563EB] tabular-nums">
                  {count} {count === 1 ? 'ad' : 'ads'}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Location-Based Hub Strip */}
      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#2563EB]" />
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                Browse Location-Based Industrial Listings
              </h3>
            </div>
            <Link
              to="/marketplace"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              All Locations →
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
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB]"
                >
                  <span>{item.city}</span>
                  {cityCount > 0 && (
                    <span className="font-mono text-[10px] text-slate-500">({cityCount})</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-[1440px] px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              Featured Industrial Listings
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              High-grade CNC machinery, non-ferrous metals, transformers, and plant equipment.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            <span>Explore Marketplace</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {/* Latest Products (Fresh Recommendations OLX Grid) */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              Latest Machinery &amp; Scrap Listings
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Fresh direct-seller listings posted across Indian industrial estates. Contact sellers free.
            </p>
          </div>
          <Link
            to="/post-ad"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] whitespace-nowrap"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Sell Your Asset Free</span>
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {latestListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
          >
            <span>Load All {activeListings.length} Free Buy &amp; Sell Listings</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Official GLOBAL E-AUCTION PRIVATE LIMITED Services Section (Strictly Separate) */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                <Gavel className="h-4 w-4" />
                <span>GLOBAL E-AUCTION PRIVATE LIMITED · Official Solutions</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                Official Enterprise E-Auctions, E-SCM &amp; E-Procurement
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Separate from the free Buy &amp; Sell marketplace, our enterprise division conducts
                regulated Forward (FA), Reverse (RA), and Rank Auctions, Bank/SARFAESI property
                disposals, and turnkey plant liquidations governed by official EMD and STC.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {OFFICIAL_AUCTION_SERVICES.slice(0, 8).map((svc) => (
                  <Link
                    key={svc.id}
                    to={svc.targetRoute}
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 transition-colors hover:border-[#2563EB] hover:bg-white"
                  >
                    <p className="font-mono text-[10px] font-semibold text-[#2563EB]">
                      {svc.code}
                    </p>
                    <p className="mt-1 font-display text-sm font-bold text-[#0F172A]">
                      {svc.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{svc.subtitle}</p>
                  </Link>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/auctions"
                  className="inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
                >
                  <span>Explore Official E-Auctions &amp; Materials</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/upcoming-auctions"
                  className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
                >
                  <span>Upcoming Catalogues ({scheduledAuctions.length})</span>
                </Link>
              </div>
            </div>

            {/* Upcoming Official Catalogues + Dynamic Admin Contact Card */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-lg border border-slate-200 bg-[#0F172A] p-6 text-white">
                <h3 className="font-display text-lg font-bold">
                  Scheduled Official Auction Catalogues
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Verified schedules &amp; admin-approved catalogues. Separate auction registration &amp; EMD apply.
                </p>

                <div className="mt-4 space-y-3">
                  {scheduledAuctions.map((lot) => (
                    <Link
                      key={lot.id}
                      to={`/auction/${lot.id}`}
                      className="block rounded-md border border-slate-700 bg-[#1E293B] p-3.5 transition-colors hover:border-blue-400"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono font-semibold text-blue-300">
                          {lot.auctionCode}
                        </span>
                        <span className="uppercase text-slate-300">{lot.status}</span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-white line-clamp-1">
                        {lot.title}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300">
                        <span>{lot.sellerName}</span>
                        <span className="font-mono tabular-nums">
                          {formatDateTime(lot.startDate)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Zero fabricated live bids · Verified EMD &amp; STC documentation</span>
                </div>
              </div>

              {/* Module 1: Dynamic Admin Contact Information Card on Homepage */}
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

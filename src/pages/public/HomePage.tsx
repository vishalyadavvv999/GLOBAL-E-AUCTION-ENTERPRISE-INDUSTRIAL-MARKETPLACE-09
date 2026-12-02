import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  Gavel,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { HERO_PLANT_IMAGE } from '../../data/mockAuctions';
import { AuctionCard } from '../../components/marketplace/AuctionCard';
import { DemoBanner } from '../../components/common/DemoBanner';

type ShowcaseTab = 'featured' | 'live' | 'upcoming' | 'recent';

export const HomePage: React.FC = () => {
  const { auctions, categories } = useMarketplace();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('featured');
  const navigate = useNavigate();

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCat !== 'all') params.set('category', selectedCat);
    navigate(`/marketplace?${params.toString()}`);
  };

  const tabLots = useMemo(() => {
    if (activeTab === 'featured') {
      return auctions.filter((a) => a.featured).slice(0, 6);
    }
    if (activeTab === 'live') {
      return auctions.filter((a) => a.status === 'live').slice(0, 6);
    }
    if (activeTab === 'upcoming') {
      return auctions.filter((a) => a.status === 'upcoming').slice(0, 6);
    }
    return [...auctions].slice(0, 6);
  }, [auctions, activeTab]);

  const liveCount = auctions.filter((a) => a.status === 'live').length;
  const upcomingCount = auctions.filter((a) => a.status === 'upcoming').length;

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        <img
          src={HERO_PLANT_IMAGE}
          alt="Heavy industrial manufacturing plant and overhead gantry crane floor"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[#0F172A]/85 to-[#0F172A]/50" />

        <div className="relative mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wider text-blue-300">
              Enterprise B2B Industrial Marketplace · globaleauctions.in
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              Transparent e-Auctions for Industrial Scrap, Machinery &amp; Surplus Assets
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
              Connect verified corporate sellers, PSUs, and financial institutions with
              qualified industrial recyclers, foundries, and manufacturing buyers across
              19 specialized sectors.
            </p>

            {/* Industrial Marketplace Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-2 rounded-lg border border-slate-700 bg-white p-2 shadow-lg sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search CNC lathe, copper scrap, transformer, location, or lot ID..."
                  className="h-10 w-full bg-transparent text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="border-t border-slate-200 sm:border-l sm:border-t-0 sm:pl-2">
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  aria-label="Select category"
                  className="h-10 w-full bg-transparent px-3 text-sm font-medium text-slate-700 focus:outline-none sm:w-52"
                >
                  <option value="all">All 19 Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <span>Search Lots</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <Link
                to="/live-auctions"
                className="inline-flex items-center gap-2 font-medium text-white hover:text-blue-300"
              >
                <span>Enter Live Bidding Floor ({liveCount} Active)</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="text-slate-600" aria-hidden="true">
                |
              </span>
              <Link
                to="/register"
                className="font-medium text-slate-300 hover:text-white"
              >
                Register as Corporate Buyer or Seller
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Proof & Volume Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-slate-200 sm:grid-cols-4 sm:divide-y-0">
          <div className="px-6 py-5">
            <p className="text-xs font-medium text-slate-500">Active Live Auctions</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {liveCount} Lots
            </p>
          </div>
          <div className="px-6 py-5">
            <p className="text-xs font-medium text-slate-500">Upcoming Schedule</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {upcomingCount} Lots
            </p>
          </div>
          <div className="px-6 py-5">
            <p className="text-xs font-medium text-slate-500">Industrial Sectors</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {categories.length} Categories
            </p>
          </div>
          <div className="px-6 py-5">
            <p className="text-xs font-medium text-slate-500">Compliance Standard</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F172A]">
              GST · TCS · KYC Verified
            </p>
          </div>
        </div>
      </section>

      {/* Main Auction Showcase (Featured / Live / Upcoming / Recently Added) */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <DemoBanner className="mb-8 rounded-md" />

        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Active &amp; Scheduled Asset Lots
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Inspect verified specifications, HSN classifications, and pre-bid EMD terms
              across industrial categories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {[
              { id: 'featured', label: 'Featured' },
              { id: 'live', label: `Live (${liveCount})` },
              { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
              { id: 'recent', label: 'Recently Added' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as ShowcaseTab)}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tabLots.map((lot) => (
            <AuctionCard key={lot.id} lot={lot} />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
          >
            <span>View Full Marketplace Catalog ({auctions.length} Sample Lots)</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 19 Industrial Categories Directory */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                Industrial Categories
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                19 specialized procurement &amp; liquidation verticals with standardized HSN
                chapters.
              </p>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
            >
              <span>Explore All 19 Categories</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/marketplace?category=${cat.slug}`}
                className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 transition-all hover:border-[#2563EB] hover:bg-white hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-500">
                      HSN {cat.hsnChapter}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                      {cat.lotCount} lots
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-sm font-semibold text-[#0F172A] group-hover:text-[#2563EB]">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {cat.shortDesc}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works & Company Services */}
      <section className="border-t border-slate-200 bg-[#F8FAFC] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* How It Works */}
            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
                How Corporate e-Bidding Works
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Audit-ready procurement workflow built for transparency and statutory
                compliance.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {[
                  {
                    step: '01. KYC & GST Onboarding',
                    desc: 'Verify corporate GSTIN, PAN, and CPCB/SPCB recyclers authorization where applicable.',
                    icon: <ShieldCheck className="h-5 w-5 text-[#2563EB]" />,
                  },
                  {
                    step: '02. Physical Yard Inspection',
                    desc: 'Download the technical catalogue and schedule gate-pass inspection at the seller facility.',
                    icon: <FileCheck2 className="h-5 w-5 text-[#2563EB]" />,
                  },
                  {
                    step: '03. Pre-Bid EMD & Live Bidding',
                    desc: 'Deposit lot-specific EMD via virtual account and submit real-time incremental bids.',
                    icon: <Gavel className="h-5 w-5 text-[#2563EB]" />,
                  },
                  {
                    step: '04. Sale Order & Dispatch',
                    desc: 'Receive H1 Sale Intimation Letter, clear GST/TCS invoice, and complete material lifting.',
                    icon: <Truck className="h-5 w-5 text-[#2563EB]" />,
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-lg border border-slate-200 bg-white p-5"
                  >
                    <div className="mb-3">{item.icon}</div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      {item.step}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Enterprise Services & Trusted Industries */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-slate-200 bg-[#0F172A] p-8 text-white">
                <h2 className="font-display text-xl font-bold">
                  Enterprise Liquidation Services
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Dedicated auction management for manufacturing plants, banks, and
                  infrastructure conglomerates.
                </p>

                <ul className="mt-6 space-y-3 text-sm text-slate-200">
                  {[
                    'Forward & Reverse e-Auction Management',
                    'Plant Valuation, Lotting & Technical Cataloguing',
                    'SARFAESI & NCLT Bank Recovery e-Auctions',
                    'Annual Scrap Rate Contract Auctions',
                    'Pan-India Verified Buyer Network',
                  ].map((service) => (
                    <li key={service} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                      <span>{service}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 border-t border-slate-800 pt-6">
                  <p className="text-xs font-medium text-slate-400">
                    Trusted Across Key Industrial Sectors
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs font-medium text-slate-200">
                    <div className="flex items-center gap-2 rounded bg-[#1E293B] px-3 py-2">
                      <Building2 className="h-3.5 w-3.5 text-blue-400" />
                      <span>Automotive OEMs</span>
                    </div>
                    <div className="flex items-center gap-2 rounded bg-[#1E293B] px-3 py-2">
                      <Building2 className="h-3.5 w-3.5 text-blue-400" />
                      <span>Power &amp; Utilities</span>
                    </div>
                    <div className="flex items-center gap-2 rounded bg-[#1E293B] px-3 py-2">
                      <Building2 className="h-3.5 w-3.5 text-blue-400" />
                      <span>Steel &amp; Smelters</span>
                    </div>
                    <div className="flex items-center gap-2 rounded bg-[#1E293B] px-3 py-2">
                      <Building2 className="h-3.5 w-3.5 text-blue-400" />
                      <span>Commercial Banks</span>
                    </div>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    to="/services"
                    className="inline-flex items-center gap-2 rounded-md bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                  >
                    <span>Explore Services</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/contact"
                    className="inline-flex items-center rounded-md border border-slate-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
                  >
                    Request Valuation
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

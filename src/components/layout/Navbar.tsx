import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bookmark,
  ChevronDown,
  Gavel,
  Layers,
  LogOut,
  Menu,
  PlusCircle,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { PRIMARY_CATEGORY_GROUPS } from '../../data/categories';
import { BrandLogo } from '../common/BrandLogo';
import { Search } from '../common/Search';
import { getDashboardPath, isStaffRole, ROLE_LABELS } from '../../utils/rbac';

const ENTERPRISE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { categories, monetizationSettings, watchlist } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (megaRef.current && !megaRef.current.contains(target)) {
        setMegaOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const portalPath = getDashboardPath(user?.role);

  const portalLabel =
    user?.role === 'admin'
      ? 'Admin Portal'
      : isStaffRole(user?.role)
      ? 'Staff Console'
      : user?.role === 'both'
      ? 'Buyer + Seller Portal'
      : user?.role === 'seller'
      ? 'Seller Portal'
      : 'Buyer Portal';

  const wishlistPath =
    user?.role === 'buyer'
      ? '/dashboard/buyer?tab=saved_ads'
      : user?.role === 'both'
      ? '/dashboard/both'
      : '/marketplace?saved=1';

  const searchParams = new URLSearchParams(location.search);
  const searchType = searchParams.get('type');
  const searchCategory = searchParams.get('category');

  const isMachineryActive =
    location.pathname === '/marketplace' &&
    (searchType === 'machinery' || searchCategory === 'machinery');
  const isCncActive =
    location.pathname === '/marketplace' && searchCategory === 'cnc-machines';
  const isElectricalActive =
    location.pathname === '/marketplace' &&
    (searchCategory === 'electrical-items' || searchCategory === 'cable-scrap');
  const isScrapActive =
    location.pathname === '/marketplace' && searchType === 'scrap';
  const isSurplusActive =
    location.pathname === '/marketplace' && searchType === 'surplus';
  const isMarketplaceAllActive =
    location.pathname === '/marketplace' &&
    !searchType &&
    !searchCategory;

  const isAuctionActive =
    location.pathname === '/auctions' ||
    location.pathname === '/live-auctions' ||
    location.pathname === '/upcoming-auctions' ||
    location.pathname.startsWith('/auction/');

  const stripLinkClass = (active: boolean) =>
    `relative flex h-11 items-center text-[12.5px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
      active ? 'text-white' : 'text-[#CBD5E1] hover:text-white'
    }`;

  const renderStripIndicator = (active: boolean) =>
    active ? (
      <motion.span
        layoutId={prefersReducedMotion ? undefined : 'nav-strip-indicator'}
        transition={{ duration: 0.2, ease: ENTERPRISE_EASE }}
        className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#60A5FA]"
      />
    ) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E3A5F]/40 bg-white shadow-[0_4px_14px_-4px_rgba(9,23,41,0.16)]">
      {/* Row 1: Primary Corporate Identity, Search & Account Utility */}
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[66px] sm:gap-6 sm:px-6 lg:px-8">
        <Link to="/" aria-label="GLOBAL E-MARKETPLACE Home" className="shrink-0">
          <BrandLogo variant="light" />
        </Link>

        {/* Prominent Desktop / Tablet Search Bar */}
        <div className="hidden flex-1 max-w-xl md:block lg:max-w-2xl">
          <Search variant="header" />
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <Link
            to="/post-ad"
            className="hidden xl:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F233C] transition-colors duration-150 hover:border-[#2563EB]/50 hover:bg-white hover:text-[#1E4FD6] whitespace-nowrap"
          >
            <PlusCircle className="h-3.5 w-3.5 text-[#1E4FD6]" />
            <span>Sell / Post Ad</span>
          </Link>

          <Link
            to={wishlistPath}
            aria-label={`Saved products (${watchlist.length})`}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#334155] transition-colors duration-150 hover:border-[#2563EB]/50 hover:text-[#1E4FD6] whitespace-nowrap"
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                watchlist.length > 0 ? 'fill-[#1E4FD6] text-[#1E4FD6]' : 'text-[#64748B]'
              }`}
            />
            <span className="hidden xl:inline">Saved</span>
            <span className="font-mono text-[11px] font-bold text-[#1E4FD6] tabular-nums">
              {watchlist.length}
            </span>
          </Link>

          {!isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex h-9 items-center justify-center rounded-lg px-3 text-xs font-semibold text-[#0F233C] transition-colors duration-150 hover:bg-[#F4F6F9] hover:text-[#1E4FD6] whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#1941B3] whitespace-nowrap"
              >
                Register Free
              </Link>
            </div>
          ) : (
            <div ref={accountRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0F233C] px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#1E4FD6] whitespace-nowrap"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#93C5FD]" />
                <span>{portalLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    initial={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                    animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4 }}
                    transition={{ duration: 0.16, ease: ENTERPRISE_EASE }}
                    className="absolute right-0 top-11 z-50 w-64 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-xl"
                  >
                    <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                      <p className="truncate text-xs font-bold text-[#0F233C]">
                        {user?.name || 'Authorized Account'}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">
                        {user?.companyName} · {user?.role ? ROLE_LABELS[user.role] : ''}
                      </p>
                    </div>
                    <div className="p-1.5">
                      <Link
                        to={portalPath}
                        className="flex items-center justify-between rounded-md px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F4F6F9] hover:text-[#1E4FD6]"
                      >
                        <span>Open {portalLabel}</span>
                        <span className="text-[11px] text-[#1E4FD6]">Dashboard →</span>
                      </Link>
                      {!isStaffRole(user?.role) && (
                        <Link
                          to="/post-ad"
                          className="flex items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#F4F6F9] hover:text-[#1E4FD6]"
                        >
                          <span>Post Free Product Ad</span>
                        </Link>
                      )}
                      <Link
                        to="/auctions"
                        className="flex items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#F4F6F9] hover:text-[#1E4FD6]"
                      >
                        <span>Official E-Auctions</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void logout();
                        }}
                        className="mt-1 flex w-full items-center gap-2 border-t border-[#E2E8F0] px-3 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F233C] hover:bg-[#F4F6F9] lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Compact Search Strip (< md) */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1.5 md:hidden">
        <Search variant="mobile" />
      </div>

      {/* Row 2: Deep Navy Category & Enterprise Navigation Strip (Desktop lg+, Zero Clipping) */}
      <div className="hidden border-t border-[#183354] bg-[#0F233C] text-white lg:block">
        <div className="mx-auto flex h-11 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4 xl:gap-5">
            {/* Mega-menu All Categories Trigger */}
            <div ref={megaRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMegaOpen((prev) => !prev)}
                aria-expanded={megaOpen}
                aria-label="Browse all industrial categories"
                className={`inline-flex h-8 items-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                  megaOpen
                    ? 'border-[#3B82F6] bg-[#1E4FD6] text-white'
                    : 'border-[#25456D] bg-[#152E4D] text-white hover:border-[#3B82F6]/70 hover:bg-[#19385E]'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-[#93C5FD]" />
                <span>All Categories</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {megaOpen && (
                  <motion.div
                    initial={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
                    className="fixed left-0 right-0 top-[111px] z-50 border-b border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xl"
                  >
                    <div className="mx-auto max-w-[1440px] px-6 py-6">
                      <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                        <div>
                          <p className="text-xs font-semibold text-[#1E4FD6]">
                            Industrial Marketplace Directory
                          </p>
                          <p className="text-sm font-semibold text-[#0F233C]">
                            Browse Scrap, Machinery, Electrical, Construction &amp; Plant Equipment
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Link
                            to="/categories"
                            className="rounded-md border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#2563EB] hover:text-[#1E4FD6]"
                          >
                            All {categories.length} Categories
                          </Link>
                          <Link
                            to="/post-ad"
                            className="rounded-md border border-[#1E4FD6] px-3 py-1.5 text-xs font-semibold text-[#1E4FD6] hover:bg-[#EFF6FF]"
                          >
                            Post Free Ad
                          </Link>
                          <Link
                            to="/bulk-upload"
                            className="rounded-md bg-[#1E4FD6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1941B3]"
                          >
                            Bulk Excel Upload
                          </Link>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3.5 xl:grid-cols-4">
                        {PRIMARY_CATEGORY_GROUPS.map((group) => {
                          const matchedCats = categories.filter(
                            (c) => c.primaryGroup === group
                          );
                          const targetSlug = matchedCats[0]?.slug || 'machinery';
                          return (
                            <div
                              key={group}
                              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                            >
                              <Link
                                to={`/marketplace?category=${encodeURIComponent(targetSlug)}`}
                                className="text-xs font-bold text-[#0F233C] hover:text-[#1E4FD6]"
                              >
                                {group}
                              </Link>
                              <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1">
                                {matchedCats.map((c) => (
                                  <Link
                                    key={c.id}
                                    to={`/marketplace?category=${encodeURIComponent(c.slug)}`}
                                    className="text-[11px] font-medium text-[#64748B] hover:text-[#1E4FD6]"
                                  >
                                    {c.name}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Clean Single-Line Category & Portal Links */}
            <nav
              className="flex items-center gap-5 xl:gap-6"
              aria-label="Category and marketplace navigation"
            >
              <NavLink to="/" end className={({ isActive }) => stripLinkClass(isActive)}>
                {({ isActive }) => (
                  <>
                    <span>Home</span>
                    {renderStripIndicator(isActive)}
                  </>
                )}
              </NavLink>

              <Link to="/marketplace" className={stripLinkClass(isMarketplaceAllActive)}>
                <span>All Products</span>
                {renderStripIndicator(isMarketplaceAllActive)}
              </Link>

              <Link
                to="/marketplace?type=machinery"
                className={stripLinkClass(isMachineryActive)}
              >
                <span>Machinery</span>
                {renderStripIndicator(isMachineryActive)}
              </Link>

              <Link
                to="/marketplace?category=cnc-machines"
                className={stripLinkClass(isCncActive)}
              >
                <span>CNC</span>
                {renderStripIndicator(isCncActive)}
              </Link>

              <Link
                to="/marketplace?category=electrical-items"
                className={stripLinkClass(isElectricalActive)}
              >
                <span>Electrical</span>
                {renderStripIndicator(isElectricalActive)}
              </Link>

              <Link to="/marketplace?type=scrap" className={stripLinkClass(isScrapActive)}>
                <span>Metal Scrap</span>
                {renderStripIndicator(isScrapActive)}
              </Link>

              <Link
                to="/marketplace?type=surplus"
                className={`hidden xl:flex ${stripLinkClass(isSurplusActive)}`}
              >
                <span>Surplus</span>
                {renderStripIndicator(isSurplusActive)}
              </Link>
            </nav>
          </div>

          {/* Right Strip: Official E-Auctions Gateway + Corporate Pages */}
          <div className="flex items-center gap-4 shrink-0 border-l border-white/15 pl-4">
            <Link
              to="/auctions"
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                isAuctionActive
                  ? 'border-[#3B82F6] bg-[#1E4FD6] text-white'
                  : 'border-[#2563EB]/40 bg-[#1E4FD6]/15 text-[#93C5FD] hover:border-[#60A5FA] hover:bg-[#1E4FD6] hover:text-white'
              }`}
            >
              <Gavel className="h-3.5 w-3.5" />
              <span>Official E-Auctions</span>
            </Link>

            <Link
              to="/services"
              className="hidden xl:inline-flex h-11 items-center text-xs font-medium text-[#CBD5E1] transition-colors hover:text-white whitespace-nowrap"
            >
              Services
            </Link>

            <Link
              to="/about"
              className="hidden xl:inline-flex h-11 items-center text-xs font-medium text-[#CBD5E1] transition-colors hover:text-white whitespace-nowrap"
            >
              About
            </Link>

            <Link
              to="/contact"
              className="inline-flex h-11 items-center text-xs font-medium text-[#CBD5E1] transition-colors hover:text-white whitespace-nowrap"
            >
              Contact
            </Link>
          </div>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, height: 'auto' }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: ENTERPRISE_EASE }}
            className="overflow-hidden border-t border-[#E2E8F0] bg-white lg:hidden"
          >
            <nav className="flex max-h-[76vh] flex-col space-y-1 overflow-y-auto px-4 py-4">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#0F233C] hover:bg-[#F4F6F9]"
              >
                Home
              </Link>
              <Link
                to="/marketplace"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#0F233C] hover:bg-[#F4F6F9]"
              >
                All Industrial Products
              </Link>
              <Link
                to="/marketplace?type=machinery"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
              >
                Industrial Machinery &amp; CNC
              </Link>
              <Link
                to="/marketplace?type=scrap"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
              >
                Metal Scrap &amp; Recycling
              </Link>
              <Link
                to="/marketplace?category=electrical-items"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
              >
                Electrical Equipment &amp; Cables
              </Link>
              <Link
                to="/marketplace?category=construction-equipment"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
              >
                Construction Equipment
              </Link>
              <Link
                to="/categories"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
              >
                Browse All {categories.length} Categories
              </Link>
              <Link
                to="/post-ad"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#1E4FD6] hover:bg-[#EFF6FF]"
              >
                Post Free Product Ad
              </Link>
              <Link
                to="/auctions"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-semibold text-[#0F233C] hover:bg-[#F4F6F9]"
              >
                <span>Official E-Auctions</span>
                <span className="text-xs font-semibold text-[#1E4FD6]">FA / RA / Bank</span>
              </Link>
              <Link
                to="/services"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
              >
                Enterprise Services
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#0F233C] hover:bg-[#F4F6F9]"
              >
                Contact Us
              </Link>
              {!monetizationSettings.freeLaunchPhase && (
                <Link
                  to="/pricing"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#F4F6F9]"
                >
                  Seller Plans &amp; Promotions
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2 pt-3">
                <Link
                  to={isAuthenticated ? portalPath : '/login'}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#1E4FD6] px-4 text-sm font-semibold text-white"
                >
                  {isAuthenticated ? portalLabel : 'Login'}
                </Link>
                {!isAuthenticated ? (
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#0F233C] px-4 text-sm font-semibold text-white"
                  >
                    Register Free
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-4 text-sm font-semibold text-[#0F233C]"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

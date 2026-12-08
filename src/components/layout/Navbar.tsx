import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, Search as SearchIcon, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { PRIMARY_CATEGORY_GROUPS } from '../../data/categories';
import { BrandLogo } from '../common/BrandLogo';
import { Search } from '../common/Search';
import { getDashboardPath, isStaffRole } from '../../utils/rbac';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { categories, monetizationSettings } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchDrawerOpen, setSearchDrawerOpen] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
    setSearchDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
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
      ? 'My Portal'
      : user?.role === 'seller'
      ? 'Seller Portal'
      : 'Buyer Portal';

  const searchType = new URLSearchParams(location.search).get('type');
  const isScrapActive = location.pathname === '/marketplace' && searchType === 'scrap';
  const isMachineryActive = location.pathname === '/marketplace' && searchType === 'machinery';
  const isMarketplaceActive =
    (location.pathname === '/marketplace' && searchType !== 'scrap' && searchType !== 'machinery') ||
    location.pathname.startsWith('/listing/');

  const baseLinkClass =
    'relative py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0';

  const navClass = (active: boolean) =>
    `${baseLinkClass} ${
      active
        ? 'text-[#2457C5] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#2457C5]'
        : 'text-[#172B43] hover:text-[#2457C5]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5EAF0] bg-white">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Clean Brand Wordmark */}
        <Link to="/" aria-label="GLOBAL E-MARKETPLACE Home" className="shrink-0">
          <BrandLogo variant="light" />
        </Link>

        {/* Primary Single-Row Enterprise Navigation */}
        <nav
          className="hidden lg:flex items-center gap-4 xl:gap-5"
          aria-label="Primary navigation"
        >
          <NavLink to="/" end className={({ isActive }) => navClass(isActive)}>
            Home
          </NavLink>

          <div ref={megaRef} className="relative flex items-center gap-1">
            <Link to="/marketplace" className={navClass(isMarketplaceActive)}>
              Marketplace
            </Link>
            <button
              type="button"
              onClick={() => setMegaOpen((prev) => !prev)}
              aria-expanded={megaOpen}
              aria-label="Browse all industrial categories"
              className="inline-flex h-6 w-5 items-center justify-center rounded text-[#667085] transition-colors hover:text-[#2457C5]"
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${megaOpen ? 'rotate-180 text-[#2457C5]' : ''}`}
              />
            </button>

            {megaOpen && (
              <div className="fixed left-0 right-0 top-[68px] z-50 border-b border-[#E5EAF0] bg-white shadow-xl">
                <div className="mx-auto max-w-[1440px] px-6 py-6">
                  <div className="mb-4 flex items-center justify-between border-b border-[#E5EAF0] pb-3">
                    <div>
                      <p className="text-xs font-semibold text-[#2457C5]">
                        Industrial Marketplace Directory
                      </p>
                      <p className="text-sm font-semibold text-[#10243A]">
                        Browse Scrap, Machinery, Surplus &amp; Commercial Equipment
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Link
                        to="/categories"
                        className="rounded-md border border-[#E5EAF0] px-3 py-1.5 text-xs font-semibold text-[#172B43] hover:border-[#2457C5] hover:text-[#2457C5]"
                      >
                        All {categories.length} Categories
                      </Link>
                      <Link
                        to="/post-ad"
                        className="rounded-md border border-[#2457C5] px-3 py-1.5 text-xs font-semibold text-[#2457C5] hover:bg-[#2457C5]/5"
                      >
                        Post Free Ad
                      </Link>
                      <Link
                        to="/bulk-upload"
                        className="rounded-md bg-[#2457C5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D48A8]"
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
                          className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA]/65 p-3"
                        >
                          <Link
                            to={`/marketplace?category=${encodeURIComponent(targetSlug)}`}
                            className="text-xs font-bold text-[#10243A] hover:text-[#2457C5]"
                          >
                            {group}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1">
                            {matchedCats.map((c) => (
                              <Link
                                key={c.id}
                                to={`/marketplace?category=${encodeURIComponent(c.slug)}`}
                                className="text-[11px] font-medium text-[#667085] hover:text-[#2457C5]"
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
              </div>
            )}
          </div>

          <Link to="/marketplace?type=scrap" className={navClass(isScrapActive)}>
            Scrap
          </Link>

          <Link to="/marketplace?type=machinery" className={navClass(isMachineryActive)}>
            Machinery
          </Link>

          <NavLink
            to="/auctions"
            className={({ isActive }) =>
              navClass(
                isActive ||
                  location.pathname === '/live-auctions' ||
                  location.pathname === '/upcoming-auctions' ||
                  location.pathname.startsWith('/auction/')
              )
            }
          >
            E-Auctions
          </NavLink>

          <NavLink
            to="/services"
            className={({ isActive }) =>
              navClass(
                isActive ||
                  location.pathname === '/sell-through-global' ||
                  location.pathname === '/logistics-inspection'
              )
            }
          >
            Services
          </NavLink>

          <NavLink to="/about" className={({ isActive }) => navClass(isActive)}>
            About Us
          </NavLink>

          <NavLink to="/contact" className={({ isActive }) => navClass(isActive)}>
            Contact Us
          </NavLink>

          {!monetizationSettings.freeLaunchPhase && (
            <NavLink to="/pricing" className={({ isActive }) => navClass(isActive)}>
              Plans
            </NavLink>
          )}
        </nav>

        {/* Search & Account CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden 2xl:block">
            <Search variant="navbar" />
          </div>

          <button
            type="button"
            onClick={() => setSearchDrawerOpen((prev) => !prev)}
            className="hidden lg:inline-flex 2xl:hidden h-9 w-9 items-center justify-center rounded-md border border-[#E5EAF0] bg-[#F5F7FA] text-[#172B43] transition-colors hover:border-[#2457C5] hover:bg-white hover:text-[#2457C5]"
            aria-label="Toggle product search"
            aria-expanded={searchDrawerOpen}
          >
            {searchDrawerOpen ? <X className="h-4 w-4" /> : <SearchIcon className="h-4 w-4" />}
          </button>

          <Link
            to={isAuthenticated ? portalPath : '/login'}
            className="hidden sm:inline-flex h-9 items-center justify-center rounded-md bg-[#2457C5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8] whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? portalLabel : 'Login / Register'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA] lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Compact Desktop Search Strip (1024px - 1535px) */}
      {searchDrawerOpen && (
        <div className="hidden lg:block 2xl:hidden border-t border-[#E5EAF0] bg-[#F5F7FA] px-6 py-3">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
            <div className="flex-1 max-w-2xl">
              <Search variant="mobile" onNavigate={() => setSearchDrawerOpen(false)} />
            </div>
            <div className="flex items-center gap-3 text-xs text-[#667085]">
              <Link to="/post-ad" className="font-semibold text-[#2457C5] hover:underline">
                Post Free Ad
              </Link>
              <span>·</span>
              <Link to="/categories" className="font-semibold hover:text-[#2457C5]">
                All {categories.length} Categories
              </Link>
              <span>·</span>
              <Link to="/sell-through-global" className="font-semibold hover:text-[#2457C5]">
                Sell Through Global
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E5EAF0] bg-white px-4 py-4 lg:hidden">
          <div className="mb-3">
            <Search variant="mobile" onNavigate={() => setMobileOpen(false)} />
          </div>
          <nav className="flex flex-col space-y-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Home
            </Link>
            <Link
              to="/marketplace"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Marketplace
            </Link>
            <Link
              to="/marketplace?type=scrap"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Scrap Marketplace
            </Link>
            <Link
              to="/marketplace?type=machinery"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Machinery &amp; CNC
            </Link>
            <Link
              to="/categories"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Browse All {categories.length} Categories
            </Link>
            <Link
              to="/post-ad"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#2457C5] hover:bg-[#F5F7FA]"
            >
              Post Free Product Ad
            </Link>
            <Link
              to="/auctions"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
            >
              <span>E-Auctions</span>
              <span className="text-xs font-semibold text-[#B5690F]">Official</span>
            </Link>
            <Link
              to="/services"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Services
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA]"
            >
              About Us
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Contact Us
            </Link>
            {!monetizationSettings.freeLaunchPhase && (
              <Link
                to="/pricing"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA]"
              >
                Seller Plans &amp; Promotions
              </Link>
            )}
            <div className="grid grid-cols-2 gap-2 pt-3">
              <Link
                to={isAuthenticated ? portalPath : '/login'}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-md bg-[#2457C5] px-4 text-sm font-semibold text-white"
              >
                {isAuthenticated ? portalLabel : 'Login'}
              </Link>
              {!isAuthenticated ? (
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-md bg-[#10243A] px-4 text-sm font-semibold text-white"
                >
                  Register Free
                </Link>
              ) : (
                <Link
                  to="/compare"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-4 text-sm font-semibold text-[#172B43]"
                >
                  Compare
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

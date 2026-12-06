import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { PRIMARY_CATEGORY_GROUPS } from '../../data/categories';
import { BrandLogo } from '../common/BrandLogo';
import { Search } from '../common/Search';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { categories, monetizationSettings } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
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

  const portalPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'both'
      ? '/dashboard/both'
      : user?.role === 'seller'
      ? '/dashboard/seller'
      : '/dashboard/buyer';

  const portalLabel =
    user?.role === 'admin'
      ? 'Admin Portal'
      : user?.role === 'both'
      ? 'My Portal'
      : user?.role === 'seller'
      ? 'Seller Portal'
      : 'Buyer Portal';

  const isBuyActive = location.pathname === '/marketplace' || location.pathname === '/categories';

  const baseLinkClass =
    'relative py-1 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0';

  const navClass = (active: boolean) =>
    `${baseLinkClass} ${
      active
        ? 'text-[#2457C5] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-[#2457C5]'
        : 'text-[#172B43] hover:text-[#2457C5]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5EAF0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link to="/" aria-label="GLOBAL E-AUCTION Home" className="shrink-0">
          <BrandLogo variant="light" showTagline />
        </Link>

        {/* Primary Single-Row Navigation */}
        <nav
          className="hidden lg:flex items-center gap-5 xl:gap-6"
          aria-label="Primary navigation"
        >
          {/* Categories Mega Menu Trigger */}
          <div ref={megaRef} className="relative">
            <button
              type="button"
              onClick={() => setMegaOpen((prev) => !prev)}
              aria-expanded={megaOpen}
              className={`inline-flex items-center gap-1 ${navClass(
                megaOpen || location.pathname === '/categories'
              )}`}
            >
              <span>Categories</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {megaOpen && (
              <div className="fixed left-0 right-0 top-[72px] z-50 border-b border-[#E5EAF0] bg-white shadow-xl">
                <div className="mx-auto max-w-[1440px] px-6 py-6">
                  <div className="mb-4 flex items-center justify-between border-b border-[#E5EAF0] pb-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                        Industrial Marketplace Directory
                      </p>
                      <p className="text-sm font-semibold text-[#10243A]">
                        Browse Scrap, Machinery, Surplus &amp; Commercial Equipment
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Link
                        to="/categories"
                        className="rounded-lg border border-[#E5EAF0] px-3 py-1.5 text-xs font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
                      >
                        All Categories Directory
                      </Link>
                      <Link
                        to="/bulk-upload"
                        className="rounded-lg bg-[#2457C5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D48A8]"
                      >
                        Bulk Excel Upload
                      </Link>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 xl:grid-cols-4">
                    {PRIMARY_CATEGORY_GROUPS.map((group) => {
                      const matchedCats = categories.filter(
                        (c) => c.primaryGroup === group
                      );
                      const targetSlug = matchedCats[0]?.slug || 'machinery';
                      return (
                        <div
                          key={group}
                          className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA]/60 p-3"
                        >
                          <Link
                            to={`/marketplace?category=${encodeURIComponent(targetSlug)}`}
                            className="text-xs font-bold text-[#10243A] hover:text-[#2457C5]"
                          >
                            {group}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1">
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

          <Link to="/marketplace" className={navClass(isBuyActive)}>
            Buy
          </Link>
          <NavLink to="/post-ad" className={({ isActive }) => navClass(isActive)}>
            Sell Free
          </NavLink>
          <NavLink
            to="/sell-through-global"
            className={({ isActive }) => navClass(isActive || location.pathname === '/request-auction')}
          >
            Sell Through Global
          </NavLink>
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
            to="/logistics-inspection"
            className={({ isActive }) => navClass(isActive)}
          >
            Logistics
          </NavLink>
          {!monetizationSettings.freeLaunchPhase && (
            <NavLink to="/pricing" className={({ isActive }) => navClass(isActive)}>
              Plans
            </NavLink>
          )}
          <NavLink to="/contact" className={({ isActive }) => navClass(isActive)}>
            Contact
          </NavLink>
        </nav>

        {/* Global Search + Account Action */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden xl:block">
            <Search variant="navbar" />
          </div>

          <Link
            to={isAuthenticated ? portalPath : '/login'}
            className="hidden sm:inline-flex h-10 items-center justify-center rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1D48A8] whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? portalLabel : 'Login / Register'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA] lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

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
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Home
            </Link>
            <Link
              to="/marketplace"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Buy Industrial Materials (Free)
            </Link>
            <Link
              to="/post-ad"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#2457C5] hover:bg-[#F5F7FA]"
            >
              Sell Products — Post Free Ad
            </Link>
            <Link
              to="/bulk-upload"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Bulk Excel Product Upload
            </Link>
            <Link
              to="/sell-through-global"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
            >
              Sell Through Global E-Auction
            </Link>
            <Link
              to="/auctions"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
            >
              <span>Official E-Auctions</span>
              <span className="rounded bg-[#F29D38]/15 px-2 py-0.5 text-[11px] font-semibold text-[#B5690F]">
                Official
              </span>
            </Link>
            <Link
              to="/logistics-inspection"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Logistics &amp; Inspection
            </Link>
            {!monetizationSettings.freeLaunchPhase && (
              <Link
                to="/pricing"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA]"
              >
                Seller Plans &amp; Promotions
              </Link>
            )}
            <Link
              to="/categories"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#667085] hover:bg-[#F5F7FA]"
            >
              All Industrial Categories
            </Link>
            <Link
              to="/services"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#667085] hover:bg-[#F5F7FA]"
            >
              Enterprise E-SCM &amp; Services
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Contact Us
            </Link>
            <div className="grid grid-cols-2 gap-2 pt-3">
              <Link
                to={isAuthenticated ? portalPath : '/login'}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#2457C5] px-4 text-sm font-semibold text-white"
              >
                {isAuthenticated ? portalLabel : 'Login'}
              </Link>
              {!isAuthenticated ? (
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#10243A] px-4 text-sm font-semibold text-white"
                >
                  Free Register
                </Link>
              ) : (
                <Link
                  to="/compare"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-4 text-sm font-semibold text-[#172B43]"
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

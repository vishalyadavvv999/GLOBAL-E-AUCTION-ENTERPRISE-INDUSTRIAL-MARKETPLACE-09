import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { Search } from '../common/Search';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { categories } = useMarketplace();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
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
      : user?.role === 'seller'
      ? '/dashboard/seller'
      : '/dashboard/buyer';

  const portalLabel =
    user?.role === 'admin'
      ? 'Admin Portal'
      : user?.role === 'seller'
      ? 'Seller Portal'
      : 'Buyer Portal';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
      isActive
        ? 'text-[#0F172A] border-b-2 border-[#2563EB]'
        : 'text-slate-600 hover:text-[#0F172A]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div
        ref={megaRef}
        className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8"
      >
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
        >
          GLOBAL E-AUCTION
        </Link>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden lg:flex items-center gap-6">
          <NavLink to="/marketplace" className={navLinkClass}>
            Marketplace
          </NavLink>
          <NavLink to="/live-auctions" className={navLinkClass}>
            Live Auctions
          </NavLink>
          <NavLink to="/upcoming-auctions" className={navLinkClass}>
            Upcoming
          </NavLink>

          <button
            type="button"
            onClick={() => setMegaOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              megaOpen || location.pathname === '/categories'
                ? 'text-[#0F172A] border-b-2 border-[#2563EB]'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
            aria-expanded={megaOpen}
          >
            <span>Categories</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-150 ${
                megaOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <NavLink to="/services" className={navLinkClass}>
            Services
          </NavLink>
        </nav>

        {/* Zone 3: Global Search + 1 primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:block">
            <Search variant="navbar" />
          </div>

          <Link
            to={isAuthenticated ? portalPath : '/login'}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? portalLabel : 'Sign In'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Desktop Mega Menu Panel */}
        {megaOpen && (
          <div className="absolute left-0 right-0 top-16 z-50 border-b border-slate-200 bg-white shadow-lg">
            <div className="mx-auto max-w-[1440px] px-8 py-8">
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-9">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      Industrial Auction Categories (19 Sectors)
                    </h3>
                    <Link
                      to="/categories"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap"
                    >
                      <span>View All Categories</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-3 gap-x-6 gap-y-2.5">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/marketplace?category=${cat.slug}`}
                        className="group flex items-center justify-between rounded px-2 py-1.5 text-sm text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#2563EB]"
                      >
                        <span className="truncate font-medium">{cat.name}</span>
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          {cat.lotCount}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="col-span-3 border-l border-slate-100 pl-8">
                  <h3 className="mb-4 text-sm font-semibold text-[#0F172A]">
                    Enterprise Desk
                  </h3>
                  <ul className="space-y-3 text-sm">
                    <li>
                      <Link
                        to="/about"
                        className="block text-slate-600 hover:text-[#0F172A]"
                      >
                        About Global E-Auction
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/services"
                        className="block text-slate-600 hover:text-[#0F172A]"
                      >
                        Corporate Asset Liquidation
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/contact"
                        className="block text-slate-600 hover:text-[#0F172A]"
                      >
                        Contact & Inspection Desk
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="block font-medium text-[#2563EB] hover:underline"
                      >
                        Register Buyer / Seller Account
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="mb-3 md:hidden">
            <Search
              variant="mobile"
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
          <nav className="flex flex-col space-y-2">
            <Link
              to="/marketplace"
              className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Marketplace
            </Link>
            <Link
              to="/live-auctions"
              className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Live Auctions
            </Link>
            <Link
              to="/upcoming-auctions"
              className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Upcoming Auctions
            </Link>
            <Link
              to="/categories"
              className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              All 19 Categories
            </Link>
            <Link
              to="/services"
              className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Our Services
            </Link>
            <Link
              to="/about"
              className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              About Us
            </Link>
            <Link
              to="/contact"
              className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Contact Us
            </Link>
            <div className="pt-2">
              <Link
                to={isAuthenticated ? portalPath : '/login'}
                className="flex w-full items-center justify-center rounded-md bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white"
              >
                {isAuthenticated ? portalLabel : 'Sign In / Register'}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

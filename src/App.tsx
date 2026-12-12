import React, { lazy, Suspense, useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { isDemoBrowsePath, isReadOnlyDemo } from './demo/readOnly';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { TradeRegionProvider } from './components/layout/TradeRegion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/common/ProtectedRoute';

import { SiteContentProvider, useSiteContent } from './cms/SiteContentProvider';
import { pageNames, type PageKey } from './cms/siteContent';
import { WebsiteMetadata, WebsitePage } from './cms/WebsitePage';
import { HomePage } from './pages/public/HomePage';
import { CompareTray } from './components/marketplace/CompareTray';
import { STAFF_ROLES } from './utils/rbac';

const SuppliersPage = lazy(() => import('./pages/public/SuppliersPage').then((module) => ({ default: module.SuppliersPage })));
const PostListingPage = lazy(() => import('./pages/public/PostListingPage').then((module) => ({ default: module.PostListingPage })));
const SellerProfilePage = lazy(() => import('./pages/public/SellerProfilePage').then((module) => ({ default: module.SellerProfilePage })));
const LiveAuctionsPage = lazy(() => import('./pages/public/LiveAuctionsPage').then((module) => ({ default: module.LiveAuctionsPage })));
const UpcomingAuctionsPage = lazy(() => import('./pages/public/UpcomingAuctionsPage').then((module) => ({ default: module.UpcomingAuctionsPage })));
const CategoriesPage = lazy(() => import('./pages/public/CategoriesPage').then((module) => ({ default: module.CategoriesPage })));
const ComparePage = lazy(() => import('./pages/public/ComparePage').then((module) => ({ default: module.ComparePage })));
const AboutPage = lazy(() => import('./pages/public/AboutPage').then((module) => ({ default: module.AboutPage })));
const ContactPage = lazy(() => import('./pages/public/ContactPage').then((module) => ({ default: module.ContactPage })));
const LogisticsInspectionPage = lazy(() => import('./pages/public/LogisticsInspectionPage').then((module) => ({ default: module.LogisticsInspectionPage })));
const LoginPage = lazy(() => import('./pages/auth/LoginPage').then((module) => ({ default: module.LoginPage })));
const AccountSecurityPage = lazy(() => import('./pages/auth/AccountSecurityPage').then((module) => ({ default: module.AccountSecurityPage })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then((module) => ({ default: module.RegisterPage })));
const MarketplacePage = lazy(() => import('./pages/public/MarketplacePage').then((module) => ({ default: module.MarketplacePage })));
const ListingDetailPage = lazy(() => import('./pages/public/ListingDetailPage').then((module) => ({ default: module.ListingDetailPage })));
const AuctionsHubPage = lazy(() => import('./pages/public/AuctionsHubPage').then((module) => ({ default: module.AuctionsHubPage })));
const SellThroughGlobalPage = lazy(() => import('./pages/public/SellThroughGlobalPage').then((module) => ({ default: module.SellThroughGlobalPage })));
const PricingPlansPage = lazy(() => import('./pages/public/PricingPlansPage').then((module) => ({ default: module.PricingPlansPage })));
const ServicesPage = lazy(() => import('./pages/public/ServicesPage').then((module) => ({ default: module.ServicesPage })));
const ProductDetailPage = lazy(() => import('./pages/product/ProductDetailPage').then((module) => ({ default: module.ProductDetailPage })));
const BulkUploadPage = lazy(() => import('./pages/public/BulkUploadPage').then((module) => ({ default: module.BulkUploadPage })));
const BuyerDashboard = lazy(() => import('./pages/buyer/BuyerDashboard').then((module) => ({ default: module.BuyerDashboard })));
const SellerDashboard = lazy(() => import('./pages/seller/SellerDashboard').then((module) => ({ default: module.SellerDashboard })));
const DualPortalPage = lazy(() => import('./pages/portal/DualPortalPage').then((module) => ({ default: module.DualPortalPage })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((module) => ({ default: module.AdminDashboard })));

const RouteLoading = () => <p role="status" className="p-6 text-sm text-[#52667A]">Loading page…</p>;

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

function PublicShell({ children }: { children: React.ReactNode }) {
  const { content } = useSiteContent();
  return <TradeRegionProvider>
    <div data-website-palette={content.brand.palette} className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#172B43]">
      <Navbar />
      {isReadOnlyDemo && <p className="bg-[#10243a] px-4 py-2.5 text-center text-sm text-white">
        Read-only management demo · Sample products and prices · Accounts, listings, enquiries and auctions are unavailable.
      </p>}
      {content.brand.announcement && <p className="bg-[#10243a] px-4 py-2.5 text-center text-sm text-white">{content.brand.announcement}</p>}
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Suspense fallback={<RouteLoading />}>{children}</Suspense>
      </main>
      <Footer />
      <CompareTray />
    </div>
  </TradeRegionProvider>;
}

const PublicLayout = () => <PublicShell><Outlet /></PublicShell>;

function DemoUnavailable() {
  return <PublicShell><section className="gem-wrap my-8 rounded-xl border border-slate-200 bg-white p-6">
    <h1 className="text-2xl font-bold">Unavailable in this demo</h1>
    <p className="my-4 text-slate-700">This feature needs the live marketplace. You can browse sample products and use search, filters and sorting.</p>
    <a className="easy-btn easy-btn-primary" href="/marketplace">Browse sample products</a>
  </section></PublicShell>;
}

function DemoRoutes() {
  const { pathname } = useLocation();
  return isReadOnlyDemo && !isDemoBrowsePath(pathname.replace(/\/$/, '') || '/') ? <DemoUnavailable /> : <Outlet />;
}

function DraftWebsite() {
  const [params] = useSearchParams();
  const requested = params.get('page') || '/';
  const page = Object.hasOwn(pageNames, requested) ? requested as PageKey : '/';
  return <SiteContentProvider preview>
    <PublicShell>{page === '/' ? <HomePage /> : page === '/services' ? <ServicesPage /> :
      page === '/contact' ? <ContactPage /> : <WebsitePage page={page} />}</PublicShell>
  </SiteContentProvider>;
}

export default function App() {
  return (
    <AuthProvider>
      <MarketplaceProvider>
        <BrowserRouter>
        <SiteContentProvider>
          <WebsiteMetadata />
          <ScrollToTop />
          <Routes>
            <Route element={<DemoRoutes />}>
            {/* Public Website & Marketplace Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/listing/:id" element={<ListingDetailPage />} />
              <Route path="/post-ad" element={<PostListingPage />} />
              <Route path="/suppliers" element={<SuppliersPage />} />
              <Route path="/seller/:id" element={<SellerProfilePage />} />
              <Route path="/auctions" element={<AuctionsHubPage />} />
              <Route path="/live-auctions" element={<LiveAuctionsPage />} />
              <Route path="/upcoming-auctions" element={<UpcomingAuctionsPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/auction/:id" element={<ProductDetailPage />} />
              <Route path="/about" element={<WebsitePage page="/about" fallback={<AboutPage />} />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/buyer-guide" element={<WebsitePage page="/buyer-guide" />} />
              <Route path="/seller-guide" element={<WebsitePage page="/seller-guide" />} />
              <Route path="/faq" element={<WebsitePage page="/faq" />} />
              <Route path="/terms" element={<WebsitePage page="/terms" />} />
              <Route path="/privacy" element={<WebsitePage page="/privacy" />} />
              <Route path="/sell-through-global" element={<SellThroughGlobalPage />} />
              <Route path="/request-auction" element={<SellThroughGlobalPage />} />
              <Route path="/logistics-inspection" element={<LogisticsInspectionPage />} />
              <Route path="/pricing" element={<PricingPlansPage />} />
              <Route path="/bulk-upload" element={<BulkUploadPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/account/security" element={<ProtectedRoute><AccountSecurityPage /></ProtectedRoute>} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Role-Protected Dashboards */}
            <Route
              path="/dashboard/buyer"
              element={
                <ProtectedRoute allowedRoles={['buyer']}>
                  <Suspense fallback={<RouteLoading />}>
                    <BuyerDashboard />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/seller"
              element={
                <ProtectedRoute allowedRoles={['seller']}>
                  <Suspense fallback={<RouteLoading />}>
                    <SellerDashboard />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/both"
              element={
                <ProtectedRoute allowedRoles={['both']}>
                  <Suspense fallback={<RouteLoading />}>
                    <DualPortalPage />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={STAFF_ROLES}>
                  <Suspense fallback={<RouteLoading />}>
                    <AdminDashboard />
                  </Suspense>
                </ProtectedRoute>
              }
            />

            <Route path="/cms-preview" element={<DraftWebsite />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </SiteContentProvider>
        </BrowserRouter>
      </MarketplaceProvider>
    </AuthProvider>
  );
}

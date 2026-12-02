# GLOBAL E-AUCTION — Enterprise Industrial Marketplace

Enterprise B2B industrial e-auction marketplace built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **React Router**, **Lucide React**, and **Axios**, structured for backend API and JWT integration.

Business Reference: [https://www.globaleauctions.in](https://www.globaleauctions.in)

---

## Key Capabilities

- **Public Industrial Marketplace**: Home, Marketplace (19 categories, multi-filter, sort, pagination), Live Auctions, Upcoming Auctions, Categories Directory, Product Details, About Us, Services, Contact Us, Login, and Registration.
- **19 Specialized Categories**: Industrial Scrap, Ferrous Scrap, Non-Ferrous Scrap, MS Scrap, GI Scrap, Copper Scrap, Aluminium Scrap, Stainless Steel Scrap, E-Waste, Electrical Equipment, Industrial Machinery, Plant & Machinery, Surplus Assets, Bank Auctions, E-Property, Vehicles, Logistics & Warehouse Assets, Plastic Scrap, and Cable Scrap.
- **Product Detail Page**: Displays Auction ID, Seller verification, Material specs, HSN code, GST/TCS breakdown, Pre-bid EMD, Live countdown timer, Bid history, Catalogue download (`.txt`), Demo EMD registration, and Incremental bidding simulation.
- **Role-Based Dashboards**:
  - **Buyer Portal**: Overview, Registrations, Active Bids, Upcoming Auctions, Watchlist, Won/Lost Auctions, Simulated EMD Ledger, Transaction History, Downloadable Invoices, Profile & Notifications.
  - **Seller Portal**: Overview, Add New Asset & Auction Request, Inventory Management, Active/Upcoming Auctions, Bidder Management, Analytics, CSV Sales Reports, Documents & Company Settings.
  - **Admin Portal**: Platform KPIs, User & KYC Approvals, Auction Approvals, Product & Category Management, Catalogue Management, EMD & Payment Ledgers, Reports, Broadcast Notifications, Website Banner CMS, and Source ZIP Download.

---

## Project Structure

```text
src/
  assets/images/        # Generated industrial photography assets
  components/
    common/             # AssetVisual, CountdownBadge, Pagination, ProtectedRoute, DemoBanner
    layout/             # Navbar (with 19-category Mega Menu), Footer, DashboardLayout
    marketplace/        # AuctionCard, FilterSidebar
  context/              # AuthContext, MarketplaceContext
  data/                 # categories.ts, mockAuctions.ts, mockUsers.ts (Sample Data)
  hooks/                # useCountdown.ts
  pages/
    admin/              # AdminDashboard.tsx
    auth/               # LoginPage.tsx, RegisterPage.tsx
    buyer/              # BuyerDashboard.tsx
    product/            # ProductDetailPage.tsx
    public/             # Home, Marketplace, Live, Upcoming, Categories, About, Services, Contact
    seller/             # SellerDashboard.tsx
  services/             # apiClient.ts, authService.ts, auctionService.ts, productService.ts, userService.ts, paymentService.ts
  types/                # index.ts
  utils/                # formatters.ts
server.ts               # Express + Vite middleware + /api/export-zip source archive endpoint
```

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables** (optional):
   Copy `.env.example` to `.env`:
   ```env
   VITE_API_BASE_URL="/api"
   VITE_ENABLE_MOCK_API="true"
   ```

3. **Run development server** (Port 3000):
   ```bash
   npm run dev
   ```

4. **Type-check and production build**:
   ```bash
   npm run lint
   npm run build
   ```

---

## Demo Accounts & Sample Data Notice

All listings, bids, EMD transactions, and user accounts shown in default mode are **sample demonstration data** simulated in the client session. No real payments or legally binding bids are processed.

Quick Demo Accounts on `/login`:
- **Buyer**: `buyer@globaleauctions.in`
- **Seller**: `seller@globaleauctions.in`
- **Admin**: `admin@globaleauctions.in`

---

## Backend Integration Guide

1. Set `VITE_ENABLE_MOCK_API="false"` and `VITE_API_BASE_URL="https://your-api.domain/api/v1"` in `.env`.
2. `src/services/apiClient.ts` automatically attaches `Authorization: Bearer <token>` on all Axios requests and normalizes API errors.
3. Implement matching REST endpoints in your backend for `/auth/login`, `/auth/register`, `/auctions`, `/auctions/:id/bids`, `/products`, `/categories`, `/users`, and `/payments/emd`.

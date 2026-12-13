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
  data/                 # categories.ts, mockAuctions.ts, mockListings.ts (Sample Data)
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

## Local setup

Use Node.js 24 and npm. Run `npm ci`, copy `.env.example` to `.env`, set a private random JWT_SECRET, then run `npm run dev`. Open http://localhost:3000/register. Sign in at /login. Use `npm run lint` and `npm run build` before deployment. Set NODE_ENV to production and run `npm start` behind HTTPS.

## Firebase accounts

1. In Firebase Console enable Authentication → Email/Password. Create the default Cloud Firestore database in production mode.
2. In .env set FIREBASE_PROJECT_ID and FIREBASE_WEB_API_KEY from Project settings. Configure Application Default Credentials for the server with Firebase Auth and Firestore access. Locally, point GOOGLE_APPLICATION_CREDENTIALS to a private service account JSON file outside this folder. Never put it in browser code or source control.
3. Review firestore.rules and publish the restriction for marketplaceUsers. The Express server uses the Admin SDK. Remove overlapping permissive client rules. Preserve rules for any other collections in an existing project.
4. Restart the server. Register two accounts and verify distinct UIDs under Authentication and documents under marketplaceUsers. Sign out and sign back in to confirm the same profile loads. A Firebase email/password account created directly in the console starts as a pending buyer on first sign-in. Complete its business profile from the dashboard.

Both Firebase settings blank selects local accounts. Existing local or MongoDB accounts are separate and are not automatically migrated. Auctions, listings, orders, notifications and activity still use MongoDB or server/data/store.json. Use persistent storage. Public sample listings and auction lots remain for development. Replace them before accepting real transactions.

## First administrator

Register your own account and verify its exact UID in Firebase Authentication or the id in your local users store. Stop the app before changing local JSON data. From a trusted server terminal with the same environment run:

```sh
npm run admin -- YOUR_USER_ID
```

Restart and sign in at /login. The admin dashboard opens at /dashboard/admin. Use Users & Permissions to review registrations and roles. The server checks the current role and suspension status on each authenticated request. Session cookies expire after 12 hours. Suspend accounts through the marketplace to block active sessions immediately.

The previous demo accounts and shared login shortcuts are retired. The app ignores old shared browser keys. Keep backups of existing databases before upgrading.

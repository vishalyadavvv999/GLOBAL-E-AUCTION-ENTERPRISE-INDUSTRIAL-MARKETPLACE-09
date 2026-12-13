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

## Firebase App Hosting account preview

Use the Firebase Blaze plan for global-e-auction and accept any App Hosting terms shown in the console. Confirm Email/Password is enabled, the default Firestore database exists, and direct client access to marketplaceUsers is denied. Preserve any existing rules for unrelated data.

In Google Cloud Shell, sign in with a project administrator account, clone this branch into a clean directory and run `bash deploy-app-hosting.sh`. The script creates the auction-accounts backend in Singapore for the existing Firebase web app. It enables APIs, creates Secret Manager entries for the Firebase web key, signing secret and preview password, grants the backend access and deploys from the checkout. Usage can incur charges. It leaves other backends and database rules unchanged. Run it again from an updated checkout to redeploy. Do not run the separate Cloud Run script for this setup.

Open the URL reported by the Firebase CLI. In Google Secret Manager open auction-preview-password, select the latest enabled version and view its value privately. This shared password only unlocks the preview. Each tester must register or sign in separately. To grant the first admin, register your own test account, verify its email and UID in Firebase Authentication, then edit the matching marketplaceUsers document in Firestore. Set role to admin and status to verified. Sign out and sign back in.

The preview uses real Firebase identities and Firestore profiles. Use test data only. Listings and auctions are read-only samples, and activity logs and notifications are temporary per instance. The preview blocks trading, uploads, bank account changes and source downloads. Before a public launch, configure durable marketplace and document storage, review authorization and payment handling, and replace the trial access controls. Deleting the App Hosting backend does not remove accounts, Firestore data or secrets.

## Google Cloud Run private trial (alternative)

Use Google Cloud Shell under a project administrator account for global-e-auction (433163640455). Link billing, enable Firebase Email/Password and create the default Firestore database first. Check that client rules deny access to marketplaceUsers. The server uses its attached identity, so no JSON key file is needed.

Run `bash deploy-cloud-run.sh` in this repository. Enter the Firebase Web API key at the hidden prompt on the first run. Mumbai is the default. To select a different supported location before first deployment, use e.g. `REGION=asia-south2 bash deploy-cloud-run.sh`.

The script enables APIs, creates separate runtime and build identities, gives them Firebase Auth administrator, Datastore user (runtime) and Cloud Run builder (build) access, creates two private storage buckets and two secrets, then deploys auction-preview. These resources can incur charges. Use this in a dedicated project. Firebase users and profiles are real even during a trial. Use test accounts and no sensitive uploads. Web Preview in Cloud Shell on port 8080 opens the private service through the signed-in proxy. To reopen after closing the terminal run:

```sh
gcloud run services proxy auction-preview --project=global-e-auction --region=asia-south1 --port=8080
```

Use /register, then check Authentication and marketplaceUsers for matching UIDs. To grant yourself administrator access, verify your UID and email, then edit that exact document in the Firestore console. Set role to admin and status to verified and sign in again. Never grant that role through public registration.

This trial mounts the JSON store and uploads in separate buckets with a single instance and concurrency of one. Avoid writes during redeployment. Cloud Storage mounts do not provide transactional locking. Before public launch, migrate marketplace data to a transactional database, restrict document downloads, remove sample listings and review bid concurrency. The script does not open public access. Cloud Run startup refuses a missing MongoDB configuration outside trial mode.

Stopping the proxy leaves cloud resources in place. To end the trial delete auction-preview in Cloud Run. Review retained buckets, Artifact Registry images, secrets and IAM grants separately before deleting anything you need.

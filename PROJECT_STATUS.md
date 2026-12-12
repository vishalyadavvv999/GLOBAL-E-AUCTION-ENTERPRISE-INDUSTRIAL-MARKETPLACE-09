# Global E-Marketplace — Final Project Audit

**Audit date:** 11 December 2026 (UTC)
**Application revision reviewed:** `b900e8ebb0cb04d5b8d9197e17e8c1253f251ebc`
**Decision:** The tested marketplace workflows can be demonstrated in a private environment. Production readiness has not been established.

This audit changed documentation only. The live preview and its data were inspected read-only. Browser tests that created or changed records used isolated databases. The removal test moved a listing created during the audit into the Recycle Bin. No pre-existing project records were deleted, and no financial settings were changed.

## 1. Completed development and functionality status

**Passed** refers only to the checks named in the evidence column. **Partial** means that only part of the area was verified or that a known limitation remains.

| Area | Status | Evidence and limits |
| --- | --- | --- |
| Homepage and website design | Passed for the checked routes | The homepage displayed Buy Material, Sell Material, Official E-Auctions, and Contact & Support, plus industrial banners, categories, and listings. Chromium completed 96 route and viewport combinations at 320, 768, and 1440 pixels, including public routes and role-specific dashboards. The sweep reported no page overflow, broken rendered images, or JavaScript exceptions. This was a check of representative listing and auction records, not of every image or external link. |
| Navigation and language | Partial | Keyboard menu navigation and saved Hindi preference passed. Hindi covers selected navigation and forms. CMS copy, listings, and parts of the interface remain in English. |
| Buyer Portal | Passed for the main enquiry journey | Buyer registration and account access, product search, viewing a listing, guest enquiry, and signed-in message submission were exercised. The signed-in buyer received the seller’s reply in the enquiry history. Advanced buyer tools, quotation negotiation, and alerts were outside this test run. |
| Seller Portal | Passed for the main listing journey | A newly registered seller uploaded a photo, submitted a listing, logged in with email and password, received and replied to enquiries, edited the listing and changed its price to zero, then moved the audit listing to the Recycle Bin. Bulk upload and advanced seller integrations were not end-to-end tested. |
| Admin Panel | Passed for the retained marketplace workflows | Verified database counts, role-based navigation, access denial, buyer, seller and company views, listing approvals, reports and Excel download, contact settings view, activity log view, and listing recovery. A staff session without the relevant permission could not use restricted views. Admin-only auction, EMD verification, payment and monetisation paths checked in the preview returned 404. |
| Product and category management | Passed for checked operations | A new pending listing was unavailable to guests until approved. Approved listings were searchable. A category created in the test database appeared in Category Management and the dashboard total. Category creation and viewing were verified. Existing category records without a creation event have no recorded creation date. Browser-side filtering and pagination remain untested at large volumes. |
| Company verification | Passed for checked operations | A KYC request was submitted and approved. The audit checked an uploaded KYC file and blocked an unrelated buyer and a signed-out visitor from downloading it. An authorized reviewer could download it. No real company documents were used. |
| Enquiry management | Passed for the checked workflows | Guest and signed-in enquiries were saved. Seller replies appeared in the buyer’s enquiry history. Invalid contact details were rejected. Another buyer and staff without enquiry permission could not access or modify the tested record. Admin business enquiry and RFQ records were visible. The full RFQ negotiation lifecycle remains unverified. |
| Website Content and SEO | Partial | An administrator edited a banner, saved a private draft, opened desktop and mobile previews, and published it to the isolated public site. A content editor without publish permission was denied. The preview served `robots.txt` and `sitemap.xml`. Scheduled publication, revision restore, legal approval, and the full media and page management workflows were not revalidated in this audit. |
| Public official auctions | Partial | The public auction feed and auction pages loaded. The ledger isolation check passed. Live bidding, EMD registration and refunds, settlement, and catalogue publication were not tested as full workflows. |
| Payments and monetisation | Restricted in the Admin Panel. Backend shutdown is incomplete. | Free launch is active. Listing fees, subscriptions, and commissions report false. Specialist admin endpoints are gated. The preview still reports payment configuration enabled, with Razorpay credentials unconfigured. Source review shows that authenticated financial routes remain mounted. No checkout, deposit, refund, settlement, or real payment was run. |

## 2. Technology details

| Technology | Purpose |
| --- | --- |
| TypeScript, JavaScript, HTML, CSS | Application code, browser behavior, page structure, and styling. React components use TypeScript with JSX, usually in `.tsx` files. |
| React 19 and React Router | Render pages and navigate between public pages and account areas. |
| Tailwind CSS 4 and shared CSS | Typography, spacing, responsive layouts, and visual styling. |
| Vite and tsx | Vite builds the frontend and serves it in development. tsx runs the TypeScript server during local development. |
| Node.js and Express 4 | Run the backend and its API. Express also serves the built website. |
| MongoDB and Mongoose 9 | MongoDB stores most business records when connected. Mongoose defines and reads those records. |
| Local JSON and filesystem | Provide a development and preview database and retain uploaded files. |
| Axios | Sends frontend requests to the API and returns normalized error messages. |
| Node crypto and signed session tokens | Protect passwords using salted scrypt hashes. Signed tokens identify the session, and the server checks staff permissions on protected operations. The session cookie is HTTP-only. |
| Lucide, Motion, D3 | Interface icons, animations, and charts. |
| SheetJS `xlsx`, Mammoth, pdf-parse, JSZip | Spreadsheet import and export, document extraction, and ZIP packaging. Several catalogue and archive actions remain disabled in the Admin Panel. |
| ImageMagick 7 and optional Google Gen AI | Image conversion in the CMS and optional AI-assisted catalogue extraction. AI extraction was not tested. |

### Request and storage flow

```text
Browser → React page → Axios /api request → Express route
      → Session and permission checks where required
      → Data store (MongoDB or local JSON)
      → Filesystem for stored media and documents
      → Response back to the page
```

- `src/pages/` contains the public site and the Buyer, Seller, and Admin portals. `src/context/` holds shared session and marketplace state. `src/services/` contains API clients. `src/cms/` connects published website content to the public pages.
- `server.ts` starts the frontend server and mounts the API routers. `server/routes/` contains operations. `server/middleware/` handles authorization and inactive specialist routes. `server/db/` and `server/models/` implement storage.
- Browser storage holds convenience items such as saved searches, recently viewed material, and the Hindi preference. Server-side records remain the source for listings, enquiries, administration, and published CMS content.
- Public uploads use `uploads/`. Confidential KYC documents and CMS files have separate storage under `server/data/`. KYC downloads require an authorized session.

## 3. Database verification and record inventory

### Current Cloud preview

`GET /api/health` reported **`local-store`**, production server mode, and **free marketplace launch enabled**. The preview served the same frontend asset as the audited build. Production server mode describes how files are served. It is not a readiness decision. The hosted portal returned **401** without a Cloud owner session.

The active local store was inspected read-only. At the time of inspection it contained:

| Records | Count |
| --- | ---: |
| User accounts | 12 |
| Marketplace listings | 17 |
| Categories | 25 |
| Product enquiries / business enquiries | 1 / 1 |
| Auction lots | 5 |
| EMD records / legacy auction transactions | 3 / 2 |
| Company verification requests / catalogues | 0 / 0 |

Eight accounts match known demonstration account markers. Two EMD rows are explicitly marked as demonstration records. No preview account matched the audit email-marker check. All 12 account IDs, 17 listing IDs, 5 auction IDs, both enquiry IDs, and the EMD and legacy transaction IDs were already present in the repository’s tracked snapshot. The five auctions were not marked as samples. That flag alone does not establish that a lot is a real or approved commercial auction. The two tracked catalogue upload files are named as smoke-test files. Counts are an inventory for review, not operational business metrics.

### Persistence verified in isolated environments

- **Local JSON:** Registered a new test account. The record was written to the local file, and login returned the same account ID from a fresh server process using that file.
- **MongoDB:** The audit server’s health endpoint reported `mongodb`. A fresh process read the approved listing’s saved edit, zero price, photo reference, Recycle Bin status, and seller reply. Tests also covered ledger ownership and private KYC file access.
- **Backup caveat:** MongoDB mode still reads legacy auction transaction history from local JSON. Uploaded files live on disk. A MongoDB backup alone will not contain those files or the local transaction history.

## 4. Release blockers

| Priority | Finding | Evidence and decision required |
| --- | --- | --- |
| Blocker | Seeded administrator credentials remain usable through normal login | With the demo endpoint returning 403 in an isolated local copy, ordinary login still accepted the seeded administrator credentials. Startup can also seed or restore missing demo accounts in MongoDB. Before wider access, management should approve secure administrator provisioning and a plan for handling existing demo accounts. Credentials are intentionally omitted from this report. |
| Blocker | Finance modules are hidden in the Admin Panel, with some backend routes still mounted | The preview reported `paymentConfig.enabled=true` and `razorpayConfigured=false`. EMD verification, revenue, catalogue and payment-settings admin checks returned 404. Source review found authenticated auction registration and payment routes outside that admin restriction. Full backend disablement needs a separately approved change and verification before external release. |
| High | The dependency scan reported a high-severity finding in `xlsx` | `npm audit --omit=dev` on the fresh audit install reported one high finding. Review the dependency and spreadsheet upload path before release. |
| High | MongoDB failures can switch the app to a different database | The server can start using local JSON when a configured MongoDB connection fails. Operational checks must verify `dbMode` and treat an unexpected switch as a deployment problem. |
| High | Demonstration data is tracked with the source | The repository contains a starter data snapshot and sample uploads. Review ownership, confidentiality and retention before distribution. The audit did not alter or remove records. |
| High | Auction lifecycle and deployment recovery remain unverified | Live bidding, registration and deposit handling, refunds, settlements, catalogue publication, and full data/media restore need an isolated staging regression. Do not use live money in a demonstration. |
| Medium | Installation and operational limits | Plain npm install reproduced an esbuild peer conflict. Bun 1.3.14 rejected the checked-in lockfile version. The fresh npm compatibility install passed. Vite flagged a bundle over 500 kB before compression and a configuration compatibility warning. Scale testing, real phone and assistive-technology testing, and full CMS verification remain open. |

The audit did not change application code, toggle any feature, initiate a payment, or attempt to verify preview access using seeded credentials.

## 5. Director’s demonstration

Use a private test copy and three browser profiles so the Buyer, Seller, and Admin sessions stay separate. Have a staff administrator provide a pre-authorized demo-environment account privately. Prepare a non-confidential photo and a clearly marked sample material listing. Leave EMD, bidding, checkout, and payments outside the walkthrough.

| Step | What to do | What to point out |
| --- | --- | --- |
| 1. Open the site | Show the homepage on desktop and mobile. Select Buy Material and try a category or a search such as “copper.” | Visitors can start finding stock without registering. |
| 2. Register a seller | Select Sell Material and Create a free account. Choose Sell material and enter the test company’s contact details. | After registration, the seller returns to the listing form. |
| 3. List material | Upload the photo. Add the category, price, unit, quantity, location and description. Submit the listing. | The seller gets a review confirmation. The pending listing is not visible to buyers. |
| 4. Approve it | In the separate staff browser, open Products & Listings. Find the sample listing, open it, select Approve listing, and confirm the decision. | The Admin Panel controls what goes public and records the decision. |
| 5. Register the buyer | Register as a buyer in another browser profile, then search for the approved listing. Open the detail page and select Ask the seller. | A signed-in buyer can send a message without re-entering contact details. |
| 6. Follow up | Send a short question. In the Seller Portal, open Buyer enquiries and reply. Show the reply in the Buyer Portal. | The enquiry and response stay attached to the listing. |
| 7. Show management controls | Open Marketplace Overview, Categories, Company Verification, and Reports. Under Website Content, edit and preview a banner draft. | Staff can see the operating workload, review companies, export records, and update the website. Publish only in the test environment. |

The marketplace can give industrial stock a searchable catalogue, give smaller suppliers a way to receive enquiries, and let the company review listings and verify businesses in one place. The first management measures could be approved listings, enquiries per listing, and time to first seller reply. The audit did not measure revenue or adoption.

## 6. Build evidence, Git, and backup

- Re-ran `npm run lint` and `npm run build` at the audited application revision. Both passed. The audit also reproduced a fresh install with `npm install --legacy-peer-deps --include=dev`, built the checkout, and started its development server.
- Re-ran isolated Chromium workflow, Admin Panel and layout tests, banner editing and publishing, and cross-process persistence checks. Browser tests are QA evidence. They are not a complete security review, load test, or production sign-off.
- **Audited application commit:** `b900e8e`. The audit documentation commit follows it without changing application code. Run `git log -2 --oneline` to see both.
- **Checkpoint:** `professional-polish-baseline` points to `888fd77`. Earlier tags include `usability-baseline`, `admin-simplification-baseline`, `admin-phase-3-baseline`, and `admin-phase-2-baseline`.
- **Verified Git bundle:** `/workspace/work/final-audit-b900e8e.bundle`. `git bundle verify` confirmed complete Git history through the audited application commit. The bundle includes the tracked starter data. It does not contain the active database, private document files, or untracked uploads.
- **Runtime backups:** Existing preview backup copies are separate from the Git bundle. A coordinated backup and restore test covering the database and uploads was outside the audit. No remote Git repository was configured in the audited checkout.

Read [README.md](README.md) for local installation, startup, and the directory map. Further development or release changes await management approval.

# Management release candidate

## Product and architecture

The marketplace lets buyers browse industrial inventory, save products and send enquiries or quotations. Sellers manage company profiles, upload photographs and submit listings for approval. Staff use four Admin navigation groups for users, company verification, marketplace records, reporting and website content. The website keeps its five industrial banners and Official E-Auctions browsing. EMD, escrow, payments and monetisation stay disabled for the release candidate.

React, React Router, TypeScript, HTML, Tailwind CSS and Vite provide the frontend. Node.js and Express serve the site and same-origin API. Mongoose connects to MongoDB. The local fallback is selected only when no database URI is configured. KYC and media files are stored on the filesystem with access rules. Passwords are stored as salted scrypt hashes. Signed sessions use a managed server secret.

| Main location | Purpose |
| --- | --- |
| `src/pages/`, `src/components/` | Public screens, workspace portals and reusable controls |
| `src/context/`, `src/services/`, `src/cms/` | Shared marketplace state, API clients and website content |
| `server.ts`, `server/routes/` | HTTP startup, asset delivery and API operations |
| `server/config/`, `server/middleware/` | Startup and authentication checks |
| `server/db/`, `server/models/` | Data persistence and MongoDB schemas |
| `docs/DEPLOYMENT_RUNBOOK.md` | Installation, production configuration, backup and rollback |

Reference patterns include industrial categories and catalogue browsing from CII Marketplace and Moglix, supplier discovery and quotations from TradeWheel and Global Trade Plaza, product and company discovery from Dial4Trade, local and used stock discovery from Quikr, and shorter onboarding from Udaan. See `COMPETITOR_FEATURE_VERIFICATION.md` and the Director’s script for details.

## Changes and evidence

- Replaced the outdated spreadsheet package with SheetJS 0.20.3, pinned in the npm lockfile. The production dependency audit reported zero known vulnerabilities in the generated lockfile. An isolated server catalogue test and browser export check exercised real spreadsheet handling.
- Added bounded sign-in and registration throttle counters and optional strict deployment configuration. Missing configuration is reported by variable name. Secrets are not printed. An isolated startup with missing values failed. A separate process returned HTTP 429 and Retry-After on excess login and registration attempts.
- A production-mode rehearsal used an isolated MongoDB database and a private session secret with demo shortcuts disabled. Standard Buyer, Seller and Admin browser sign-in was verified. The rehearsal did not use a production database or public deployment. The updated build runs internally on port 3197. The Cloud environment does not expose an HTTP URL for this port. The configured owner preview on port 3000 still runs an earlier build.
- The Phase 7 suite passed the marketplace workflow and MongoDB read-back in a fresh application process, as well as 99 route and viewport checks. Phase 6 Lighthouse measured 67 → 82 and homepage LCP 5.46 s → 2.47 s. Total blocking time rose from 141 ms to 556 ms in that lab run. These are recorded baseline measurements, not Phase 8 retests or production measurements.

## Hosting and operating estimate

The following figures are budget assumptions in USD per month for a small launch. They are not vendor quotations. Actual prices vary by region, traffic, backup retention and support plan.

| Item | Planning allowance |
| --- | ---: |
| One app instance and reverse proxy | $20–60 |
| Managed MongoDB | $25–100 |
| Persistent disk and backups | $5–30 |
| Monitoring, DNS and domain allowance | $5–25 |
| Indicative monthly total | $55–215 |

This excludes tax, staff, unusual traffic, email/SMS and disaster-recovery replicas. Collect current quotes, validate sizing with load tests and confirm provider terms before procurement.

## Release decision and future options

The isolated review build is ready for management review. Production approval still requires a verified production host and database, secret and Admin provisioning, production backup policy and restore drill, proxy-level login controls for multi-instance deployments, a decision on server-side logout revocation, production performance measurement and live auction regression. Browser-local wishlists do not sync. Financial and auction transaction workflows were not used in this release rehearsal.

Future options include account-synced saved products, better large-catalogue search, verified supplier services, sponsored listings and managed industrial sourcing. Any subscription, payment or auction revenue feature needs separate management approval and business validation.

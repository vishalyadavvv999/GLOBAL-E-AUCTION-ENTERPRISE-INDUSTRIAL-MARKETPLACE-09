# Project handover

Global E-Marketplace connects industrial buyers and suppliers. It supports product discovery and direct business enquiries, with staff moderation and a separate Official E-Auctions area.

## Feature inventory

| Area | Available |
| --- | --- |
| Public site | Homepage and five-slide industrial carousel, categories and subcategories, catalogue search, filters, sorting, product specifications, wishlist, comparison, verified supplier directory, company profiles, enquiry forms, Contact and About pages, auction discovery |
| Buyer | Registration, login, profile, saved products, enquiries and replies, buying requirements and formal quotes |
| Seller | Registration, login, company profile, three-step listing submission, photo upload, listing management and approval status, buyer enquiries and formal quotations |
| Admin | Dashboard, User Management, Marketplace Management, Website & Settings. Includes company verification, listing moderation, categories, enquiries, reports, and CMS |
| Website Content | Banners, homepage sections, website copy, branding, media, basic SEO, private draft previews, publish and revision history |
| Disabled during free launch | Payment checkout, new EMD registrations and paid plans. Escrow and monetisation are outside the demonstration |

## Technical map

| Location | Purpose |
| --- | --- |
| `src/pages/`, `src/components/` | React screens and shared controls |
| `src/context/`, `src/services/`, `src/cms/` | Session state, HTTP clients and content display |
| `server.ts`, `server/routes/`, `server/middleware/` | Node.js and Express API, permission checks, and application hosting |
| `server/db/`, `server/models/` | Local JSON persistence and Mongoose access to MongoDB |
| `public/`, `uploads/`, `server/data/` | Site assets and runtime files. Private verification files require an authorised API request |
| `docs/`, `README.md` | Setup, procedure and verification records |

TypeScript and TSX are used for application code. HTML, CSS, Tailwind CSS, Vite and React Router support the website. Node.js and Express run the API. Mongoose connects to MongoDB. Saved products use browser storage and do not sync across devices.

## Install and deploy

1. Install Node.js 24 LTS and npm. Run `npm install --legacy-peer-deps --include=dev`. For CMS uploads, install ImageMagick 7 as explained in the README.
2. Copy `.env.example` to `.env`. Leave `MONGODB_URI` blank for local JSON, or set a private URI for a separately provisioned MongoDB database. An unreachable configured database blocks startup. Store credentials outside Git.
3. Run `node --env-file=.env --import tsx server.ts`. Open `http://127.0.0.1:3000/` and check `/api/health` for the actual database mode.
4. For an approved deployment, back up database and filesystem data together. Use persistent storage for uploads, CMS media and private documents. Provision a private administrator and verify their access before rollout.
5. Run `npm run lint` and `npm run build`. Run `node --env-file=.env server.ts` with `NODE_ENV=production`, managed `JWT_SECRET`, and HTTPS at the proxy. Keep `ALLOW_DEMO_AUTH=false`, `FREE_MARKETPLACE_LAUNCH=true` and specialist modules disabled. Check health, login, private files and the public homepage before inviting users.

## Source and status

The working checkout is the local `marketplace` Git repository. No GitHub remote is configured or verified. The backup tag `phase-7-final-testing-baseline` points to `fd60fbf`. A complete pre-change Git bundle is stored in the workspace. The bundle is a source backup. Database and uploads require their own backups.

See `PHASE_7_TEST_RESULTS.md` for current verification, `PHASE_5_BACKEND_VERIFICATION.md` for restore and security details, and `PHASE_6_PERFORMANCE.md` for measured performance. Production remains pending private Admin provisioning, deployment verification, login controls, the spreadsheet dependency finding, real-user performance and live-auction regression. Future options require management approval and are listed in the demonstration script.

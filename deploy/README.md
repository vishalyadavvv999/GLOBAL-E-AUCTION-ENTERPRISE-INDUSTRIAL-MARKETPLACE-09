# Isolated management review deployment

Use a separate project, MongoDB Atlas database and persistent volumes. The `management-demo` branch remains the static showcase. This branch builds the marketplace with real API and authentication flows. Use fictional company and product records for the review.

## Application host

Build with Node.js 24 using `deploy/Dockerfile` from the repository root. Mount persistent writable storage at `/app/uploads` and `/app/server/data` for the application user. The app stores verification documents in a private subdirectory of the latter. Configure an HTTPS reverse proxy and restrict the app port to trusted infrastructure. The same server can serve the frontend and API on one HTTPS origin.

Set these in the service's private environment settings:

| Variable | Value |
| --- | --- |
| NODE_ENV | production |
| VERIFY_DEPLOYMENT_CONFIG | true |
| MANAGEMENT_REVIEW | true |
| PUBLIC_SITE_ORIGIN | Final HTTPS website origin without a trailing slash |
| MONGODB_URI | Atlas connection string for a database named `global_marketplace_management_review` and a user limited to that database |
| JWT_SECRET | Unique random value of at least 32 characters |
| ALLOW_DEMO_AUTH | false |
| FREE_MARKETPLACE_LAUNCH | true |
| ENABLE_SPECIALIST_ADMIN_MODULES | false |

Add the host's egress address to the Atlas allowlist or use a private connection. Leave payment credentials unset. Confirm `/api/health` reports `dbMode: mongodb` and `freeMarketplaceLaunch: true`.

## Optional separate Vercel frontend

Use a new project and link only the management-review branch. In a clean checkout run `node deploy/vercel-config.mjs https://YOUR-BACKEND-HOST`. The generated Vercel config builds the full frontend and proxies API calls and uploads to the backend. Keep `VITE_API_BASE_URL=/api` and put the Vercel origin in `PUBLIC_SITE_ORIGIN` on the backend. The frontend needs no database or session secrets.

## Accounts and verification

Provision the initial administrator with `node scripts/provision-review-admin.ts` after injecting `REVIEW_ADMIN_EMAIL` and a random password of at least 16 characters in `REVIEW_ADMIN_PASSWORD` through a private one-time job. Remove those two variables when provisioning finishes. Register the Buyer, Seller and Buyer + Seller accounts with long unique passwords. Transfer credentials using the company-approved password manager or another approved private channel. Signed-in users can change their password at `/account/security`. Changing it invalidates all prior sessions. Accounts without access to their current password need administrator assistance.

Verify account access, listing posting, changes and moderation, wishlist, search, filters, RFQ, messaging, category changes and CMS publication from the live origin. Restart the application and verify MongoDB records and uploaded photos remain. See [the deployment runbook](../docs/DEPLOYMENT_RUNBOOK.md) for maintenance and rollback.

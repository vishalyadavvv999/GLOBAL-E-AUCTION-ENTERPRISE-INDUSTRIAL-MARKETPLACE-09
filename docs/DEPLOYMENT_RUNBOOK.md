# Installation, deployment and maintenance

## Local setup

Use Node.js 24 LTS and npm. From the extracted source directory, run `npm ci --legacy-peer-deps --include=dev`. Windows PowerShell can use `npm.cmd`. Copy `.env.example` to `.env` the first time. Preserve an existing `.env`. Install ImageMagick 7 for CMS image uploads. Use `node --env-file=.env --import tsx server.ts` for development. Run `npm run lint` and `npm run build` to verify source and create the production frontend. See the README for Windows commands.

## Approved production environment

Start with one Linux application instance, an HTTPS reverse proxy, a managed MongoDB database, and persistent application storage. Budget 2 vCPU and 4 GB RAM as a starting estimate and test at the expected catalogue size. The app writes local files. A static site host alone cannot operate the API, CMS, verification uploads, or background storage. Confirm the reverse proxy overwrites forwarded headers and the application port is reachable only from trusted infrastructure.

| Setting | Value or source |
| --- | --- |
| `NODE_ENV` | `production` |
| `VERIFY_DEPLOYMENT_CONFIG` | `true` for rollout and staging |
| `PORT` | Internal service port, for example `3000` |
| `MONGODB_URI` | Managed secret with the intended database name. Grant access only to the application database. Test connectivity from the service host. |
| `JWT_SECRET` | Managed secret containing at least 32 characters of generated randomness. A stable value keeps sessions valid across restarts. |
| `PUBLIC_SITE_ORIGIN` | Approved HTTPS origin with no path, query or fragment |
| `ALLOW_DEMO_AUTH` | `false` |
| `FREE_MARKETPLACE_LAUNCH` | `true` |
| `ENABLE_SPECIALIST_ADMIN_MODULES` | `false` |
| `VITE_API_BASE_URL` | `/api` for same-origin calls. Set before building. |

Leave payment keys and optional AI keys unset for this release unless separately approved. Keep secrets out of source, documentation, screenshots, ZIPs, shell transcripts and CI logs. Never reuse a demo account or demo secret in production.

## Release, health and rollback

1. Obtain management approval. Pin the reviewed Git revision. Back up MongoDB and filesystem data before changing deployed software. Confirm a private administrator can sign in on the target deployment.
2. Run `npm ci --legacy-peer-deps --include=dev`, `npm run lint`, and `npm run build`. Start with `node --env-file=.env server.ts` if variables are in a managed file, or `node server.ts` if injected by the host. Keep the port behind HTTPS.
3. Verify `/api/health` reports `mongodb`, check the home page and API from a browser, verify normal logins and role protections, and confirm paid actions remain blocked.
4. If rollout fails, revert the application to the last approved build. Restore data only when required and after assessing writes made since the backup. Never use a starter snapshot as a substitute for live data.

Back up MongoDB together with `uploads/` and `server/data/`. MongoDB deployments still depend on filesystem media, private verification documents and some legacy JSON data. Define encrypted backup retention and test restores in a separate environment. Monitor health, database connectivity, failed authentication, uploads, error rates, disk space, and browser performance. Use proxy-level rate limits and alerting. The built-in login and registration limits are per process and reset on restart.

Use the separate demonstration environment for the Director’s walkthrough. The operator provisions and retrieves credentials privately. Rotate them after a demonstration or suspend the demonstration accounts when access is no longer needed.

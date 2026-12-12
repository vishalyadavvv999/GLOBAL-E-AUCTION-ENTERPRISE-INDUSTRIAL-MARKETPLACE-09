# Global E-Marketplace

Global E-Marketplace is an industrial business-to-business website for Global E-Auction Pvt. Ltd. Buyers can find materials and contact sellers. Sellers can submit listings for review and manage enquiries. Staff use the Admin Panel to manage marketplace records and website content.

Read [the Phase 7 handover](docs/PHASE_7_HANDOVER.md) and [the management demonstration script](docs/PHASE_7_DEMO.md) for the latest guidance. Read [PROJECT_STATUS.md](PROJECT_STATUS.md) for the tested features, release blockers, data inventory, and Director’s demonstration.

Read [the Phase 8 release report](docs/PHASE_8_RELEASE.md) and [the deployment runbook](docs/DEPLOYMENT_RUNBOOK.md) before planning a rollout.

## Run it on your computer

Use a copy of the project for development or demonstrations. Start with Node.js 24 LTS and npm. The audit used Node.js 24.22.3 and npm 11.19.1. You need the extracted project folder that contains `package.json` and `server.ts`. Use ImageMagick 7 if you plan to upload images to the website banner or media library.

### Windows PowerShell

Open PowerShell in the project folder. Run each command on a separate line.

```powershell
node --version
npm.cmd --version
npm.cmd ci --legacy-peer-deps --include=dev
Copy-Item .env.example .env
```

Use `npm.cmd` on Windows if PowerShell blocks the npm script shim. Run the copy command only when setting up a new `.env` file so you preserve any existing settings.

Open `.env` in a text editor and set these values for a local demonstration.

```dotenv
PORT=3000
MONGODB_URI=
ALLOW_DEMO_AUTH=false
FREE_MARKETPLACE_LAUNCH=true
ENABLE_SPECIALIST_ADMIN_MODULES=false
VITE_API_BASE_URL="/api"
```

Then start the server and leave PowerShell open.

```powershell
node --env-file=.env --import tsx server.ts
```

Open **http://127.0.0.1:3000/** in your browser. You can check whether the server is responding at **http://127.0.0.1:3000/api/health**. Open **http://127.0.0.1:3000/dashboard/admin** with a staff account supplied by the project administrator.

### macOS or Linux

Run these commands in the project folder on a new local copy.

```bash
npm ci --legacy-peer-deps --include=dev
cp .env.example .env
```

Use the same local `.env` values shown above, then run `node --env-file=.env --import tsx server.ts`.

### Build and run the built website

Run `npm run lint` and `npm run build`. Use `npm.cmd run lint` and `npm.cmd run build` on Windows if needed. The build produces `dist/`.

To serve the built website and API together, start the Express server in production mode.

```powershell
$env:NODE_ENV = "production"
node --env-file=.env server.ts
```

On macOS or Linux, use `NODE_ENV=production node --env-file=.env server.ts`. `npm run preview` starts the Vite frontend preview only.

### If setup fails

| What you see | What to check |
| --- | --- |
| `tsx is not recognized` | Run the dependency install command in the directory containing `package.json`. Include development dependencies. |
| `ERESOLVE` about Vite or esbuild | Use the audited `--legacy-peer-deps --include=dev` command. A plain install hit a peer dependency conflict. |
| `ERR_CONNECTION_REFUSED` | Keep the server terminal open. Check its startup output and open `127.0.0.1` with the port shown there. |
| Port 3000 is busy | Set `PORT=3001` in `.env` and use `http://127.0.0.1:3001/`. |
| Expected MongoDB but health shows `local-store` | Check that `MONGODB_URI` is set and reachable. A configured connection failure stops startup. A blank URI selects local JSON. |
| Banner image optimisation fails | Verify `magick -version` works. `CMS_IMAGE_COMMAND` can point to the ImageMagick binary. |

Use the checked-in npm lockfile and the compatibility flags shown above. The previous Bun lockfile was retired for this release.

## How the application is organized

| Area | What it does |
| --- | --- |
| `src/pages/` and `src/components/` | React screens and shared interface elements for visitors, buyers, sellers, and staff. |
| `src/context/` and `src/services/` | Track the signed-in account and marketplace state, and send requests to the API. |
| `src/cms/` | Shared website content types, published content, and metadata. |
| `server.ts` and `server/routes/` | Start Express and handle auth, listings, categories, enquiries, website content, and auction requests. |
| `server/middleware/` | Session checking, permission checks, and restrictions on specialist admin routes. |
| `server/db/` and `server/models/` | Read and write application data using local storage or MongoDB via Mongoose. |
| `public/` and `uploads/` | Packaged public assets and uploaded marketplace files. Private KYC files are stored separately. |

A typical request travels from a React screen to an Express route through `/api`. The server checks permissions where required, reads or writes data, and returns the result to the screen.

## Data and safety

- Local JSON data is stored in `server/data/store.json`. The repository already contains a starter snapshot. A fresh MongoDB database also receives starter records.
- In MongoDB mode, most business records and website content use MongoDB. Legacy auction transaction history still reads local JSON. Public uploads, private KYC files, and CMS media are filesystem-backed.
- Back up MongoDB or the local JSON store together with `uploads/`, `server/data/private-kyc/`, and `server/data/site-cms/` as applicable. Restore them together in an isolated copy before relying on a backup.
- Keep real secrets in local or managed environment settings. Set a stable, private `JWT_SECRET` for a managed deployment. An unset secret is regenerated on each server restart. Use `PUBLIC_SITE_ORIGIN` for the website URL used in search-engine metadata and the sitemap.
- Demo sign-in requires an explicit opt-in. Use it only with an isolated test database. The old shared demonstration password is retired. Confirm that a privately provisioned administrator can sign in before deploying the Phase 5 changes.
- Keep free-launch mode enabled and specialist admin modules disabled. Phase 5 verified that payment checkout, plan requests and new EMD registrations were blocked in this configuration. See [the Phase 5 verification report](docs/PHASE_5_BACKEND_VERIFICATION.md).

Company reference site: [Global E-Auction Pvt. Ltd.](https://www.globaleauctions.in)

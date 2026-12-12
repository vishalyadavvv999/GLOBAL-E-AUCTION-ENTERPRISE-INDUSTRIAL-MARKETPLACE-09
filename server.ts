import { marketplaceAdminOnly } from './server/middleware/marketplaceAdmin.ts';
import { requireAuth, requirePermission, requireRole } from './server/middleware/auth.ts';
import { siteContentRouter } from './server/routes/siteContentRoutes.ts';
import { privateContent, renderWebsiteDocument, robots, sitemap } from './server/services/cmsSeo.ts';
import { legacyKycPath } from './server/services/kycDocuments.ts';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { ENV, verifyDeploymentConfig } from './server/config/env.ts';
import { getDbMode, initDatabase, store } from './server/db/store.ts';
import { authRouter } from './server/routes/authRoutes.ts';
import { listingRouter } from './server/routes/listingRoutes.ts';
import { inquiryRouter } from './server/routes/inquiryRoutes.ts';
import { UPLOADS_DIR, uploadRouter } from './server/routes/uploadRoutes.ts';
import { auctionRouter } from './server/routes/auctionRoutes.ts';
import { adminRouter } from './server/routes/adminRoutes.ts';
import { managementRouter } from './server/routes/managementRoutes.ts';
import { contactRouter } from './server/routes/contactRoutes.ts';
import { catalogueRouter } from './server/routes/catalogueRoutes.ts';
import { enterpriseRouter } from './server/routes/enterpriseRoutes.ts';
import { monetizationRouter } from './server/routes/monetizationRoutes.ts';
import { ecosystemRouter } from './server/routes/ecosystemRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ZIP_EXCLUDED = new Set([
  'node_modules',
  'dist',
  '.git',
  '.aistudio',
  '.env',
  '.env.local',
  '.DS_Store',
  'uploads',
]);

function addDirectoryToZip(zip: JSZip, dirPath: string, zipFolderPath = '') {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (ZIP_EXCLUDED.has(entry.name) || (entry.name.startsWith('.env.') && entry.name !== '.env.example')) {
      continue;
    }
    const relPath = zipFolderPath ? `${zipFolderPath}/${entry.name}` : entry.name;
    if (relPath === 'server/data') {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      addDirectoryToZip(zip, fullPath, relPath);
    } else if (entry.isFile()) {
      const data = fs.readFileSync(fullPath);
      zip.file(relPath, data);
    }
  }
}

async function startServer() {
  verifyDeploymentConfig();
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '18mb' }));
  app.use(privateContent);

  // Basic CSRF origin guard for cookie-authenticated state-changing requests
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    const hasBearer =
      typeof req.headers.authorization === 'string' &&
      req.headers.authorization.startsWith('Bearer ');
    const hasCookie =
      typeof req.headers.cookie === 'string' && req.headers.cookie.includes('gea_session=');
    if (!hasBearer && hasCookie) {
      const origin = req.headers.origin || req.headers.referer;
      const host = req.headers.host;
      if (origin && host) {
        try {
          const requestOrigin = new URL(origin);
          const publicOrigin = process.env.PUBLIC_SITE_ORIGIN?.trim().replace(/\/$/, '');
          if (requestOrigin.host !== host && requestOrigin.origin !== publicOrigin) {
            res.status(403).json({ message: 'Cross-origin mutation blocked.' });
            return;
          }
        } catch {
          res.status(403).json({ message: 'Invalid request origin.' });
          return;
        }
      }
    }
    next();
  });

  try {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch (err) {
    console.warn('Could not pre-create uploads directory:', err instanceof Error ? err.message : err);
  }
  app.use(
    '/uploads',
    async (req, res, next) => {
      try {
        const pathname = legacyKycPath(`/uploads${req.path}`)?.toLowerCase().replace(/[. ]+$/g, '');
        if (pathname && (await store.listVerificationRequests()).some((request) =>
          request.documentUrls.some((document) => legacyKycPath(document.url)?.toLowerCase() === pathname)
        )) {
          res.setHeader('Cache-Control', 'private, no-store');
          res.sendStatus(404);
          return;
        }
      } catch (error) {
        next(error);
        return;
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      next();
    },
    express.static(UPLOADS_DIR)
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'global-e-auction',
      mode: ENV.isProd ? 'production' : 'development',
      dbMode: getDbMode(),
      freeMarketplaceLaunch: ENV.freeMarketplaceLaunch,
    });
  });

  app.use('/api', marketplaceAdminOnly);
  app.use('/api', authRouter);
  app.use('/api', listingRouter);
  app.use('/api', inquiryRouter);
  app.use('/api', uploadRouter);
  app.use('/api', auctionRouter);
  app.use('/api', adminRouter);
  app.use('/api', managementRouter);
  app.use('/api', contactRouter);
  app.use('/api', catalogueRouter);
  app.use('/api', enterpriseRouter);
  app.use('/api', monetizationRouter);
  app.use('/api', ecosystemRouter);
  app.use('/api', siteContentRouter);
  app.get('/robots.txt', robots);
  app.get('/sitemap.xml', (req, res, next) => { void sitemap(req, res).catch(next); });

  app.get('/api/export-zip', requireAuth, requireRole('admin'), requirePermission('manage_content'), async (_req, res) => {
    try {
      const zip = new JSZip();
      addDirectoryToZip(zip, __dirname);
      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="global-e-auction-marketplace-source.zip"'
      );
      res.send(buffer);
    } catch {
      res.status(500).json({ message: 'Unable to package source archive.' });
    }
  });

  if (!ENV.isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use('/assets', (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || !/^\/[a-z0-9_-]+-[a-z0-9_-]{8}\.(js|css)$/i.test(req.path)) {
        next();
        return;
      }
      res.vary('Accept-Encoding');
      const gzipPath = path.join(distDir, 'assets', `${req.path.slice(1)}.gz`);
      if (req.acceptsEncodings(['gzip', 'identity']) !== 'gzip' || !fs.existsSync(gzipPath)) {
        next();
        return;
      }
      res.set({
        'Content-Encoding': 'gzip',
        'Content-Type': req.path.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/javascript; charset=utf-8',
        'Cache-Control': 'public, max-age=31536000, immutable',
      }).sendFile(gzipPath, { cacheControl: false, acceptRanges: false });
    });
    app.use(express.static(distDir, {
      index: false,
      setHeaders(res, filename) {
        const asset = path.relative(distDir, filename).split(path.sep);
        if (asset.length === 2 && asset[0] === 'assets' && /-[A-Za-z0-9_-]{8}\.(?:js|css)$/.test(asset[1])) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }));
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ message: 'API route not found.' });
        return;
      }
      if (!fs.existsSync(indexHtml)) {
        res.status(503).send('Frontend build not found.');
        return;
      }
      try {
        const html = fs.readFileSync(indexHtml, 'utf8');
        res.set('Cache-Control', 'no-cache').type('html').send(await renderWebsiteDocument(html, req, res));
      } catch (error) {
        next(error);
      }
    });
  }

  const dbMode = await initDatabase();

  app.listen(ENV.port, '0.0.0.0', () => {
    console.log(
      `GLOBAL E-MARKETPLACE server listening on http://0.0.0.0:${ENV.port} (db: ${dbMode})`
    );
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});

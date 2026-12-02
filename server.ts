import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function addDirectoryToZip(zip: JSZip, dirPath: string, zipFolderPath = '') {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === '.aistudio'
    ) {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    const relPath = zipFolderPath ? `${zipFolderPath}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      addDirectoryToZip(zip, fullPath, relPath);
    } else if (entry.isFile()) {
      const data = fs.readFileSync(fullPath);
      zip.file(relPath, data);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'global-e-auction', mode: IS_PROD ? 'production' : 'development' });
  });

  app.get('/api/export-zip', async (_req, res) => {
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
        'attachment; filename="global-e-auction-source.zip"'
      );
      res.send(buffer);
    } catch (error) {
      res.status(500).json({ message: 'Unable to package source archive.' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GLOBAL E-AUCTION server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

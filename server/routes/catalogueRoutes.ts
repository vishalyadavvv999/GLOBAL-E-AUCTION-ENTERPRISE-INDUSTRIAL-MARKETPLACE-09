import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAuth, requireRole } from '../middleware/auth';
import { store } from '../db/store';
import { parseAuctionCatalogueDocument } from '../services/catalogueParser';
import { INDUSTRIAL_CATEGORIES } from '../../src/data/categories';
import type { AuctionLot, CatalogueImport, ExtractedCatalogueLot } from '../../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const CATALOGUES_DIR = path.resolve(__dirname, '..', '..', 'uploads', 'catalogues');

const MAX_CATALOGUE_BYTES = 12 * 1024 * 1024; // 12 MB
const ALLOWED_EXTS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv']);

function sanitizeOriginalFileName(name: string): string {
  const base = path.basename(name || 'catalogue.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 120) || 'catalogue.pdf';
}

function normalizeIsoDate(raw: string, fallbackOffsetHours: number): string {
  if (raw && raw.trim()) {
    const parsed = Date.parse(raw.trim());
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  return new Date(Date.now() + fallbackOffsetHours * 3600 * 1000).toISOString();
}

export const catalogueRouter = express.Router();

catalogueRouter.get(
  '/admin/catalogues',
  requireAuth,
  requireRole('admin'),
  async (_req, res) => {
    const catalogues = await store.listCatalogues();
    res.json({ catalogues });
  }
);

catalogueRouter.post(
  '/admin/catalogues/parse',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const originalRawName = String(req.body?.fileName || '').trim();
      const dataBase64 = String(req.body?.dataBase64 || '').trim();
      const mimeType = String(req.body?.mimeType || 'application/octet-stream').trim();

      if (!originalRawName || !dataBase64) {
        res.status(400).json({ message: 'Please attach a Word, Excel, or PDF catalogue file.' });
        return;
      }

      const safeOriginalName = sanitizeOriginalFileName(originalRawName);
      const ext = path.extname(safeOriginalName).toLowerCase();
      if (!ALLOWED_EXTS.has(ext)) {
        res.status(400).json({
          message: 'Unsupported file extension. Please upload DOC, DOCX, XLS, XLSX, or PDF.',
        });
        return;
      }

      const cleanBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_CATALOGUE_BYTES) {
        res.status(400).json({ message: 'Catalogue file must be between 1 byte and 12 MB.' });
        return;
      }

      if (!fs.existsSync(CATALOGUES_DIR)) {
        fs.mkdirSync(CATALOGUES_DIR, { recursive: true });
      }

      const id = `catimp-${Date.now()}`;
      const storedFileName = `${crypto.randomUUID()}-${safeOriginalName}`;
      const targetPath = path.resolve(CATALOGUES_DIR, storedFileName);
      if (!targetPath.startsWith(CATALOGUES_DIR + path.sep)) {
        res.status(400).json({ message: 'Invalid storage path.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);

      const parsed = await parseAuctionCatalogueDocument({
        buffer,
        fileName: safeOriginalName,
        ext,
        mimeType,
      });

      const record: CatalogueImport = {
        id,
        originalFileName: safeOriginalName,
        storedFileName,
        fileUrl: `/api/catalogues/${id}/download`,
        fileSize: buffer.length,
        mimeType,
        auctionTitle: parsed.auctionTitle,
        companyName: parsed.companyName,
        auctionReferenceNo: parsed.auctionReferenceNo,
        auctionDate: parsed.auctionDate,
        closingDate: parsed.closingDate,
        location: parsed.location,
        extractionMethod: parsed.extractionMethod,
        extractionWarning: parsed.extractionWarning,
        lots: parsed.lots,
        status: 'draft_review',
        publishedLotIds: [],
        createdAt: new Date().toISOString(),
      };

      await store.createCatalogue(record);
      res.status(201).json({ catalogue: record });
    } catch (err) {
      res.status(500).json({
        message:
          err instanceof Error
            ? `Failed to process catalogue: ${err.message}`
            : 'Unable to parse auction catalogue.',
      });
    }
  }
);

catalogueRouter.put(
  '/admin/catalogues/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const id = String(req.params.id || '').trim();
    const existing = await store.findCatalogueById(id);
    if (!existing) {
      res.status(404).json({ message: 'Catalogue draft not found.' });
      return;
    }

    const updated = await store.updateCatalogue(id, {
      auctionTitle:
        typeof req.body?.auctionTitle === 'string'
          ? req.body.auctionTitle.trim()
          : existing.auctionTitle,
      companyName:
        typeof req.body?.companyName === 'string'
          ? req.body.companyName.trim()
          : existing.companyName,
      auctionReferenceNo:
        typeof req.body?.auctionReferenceNo === 'string'
          ? req.body.auctionReferenceNo.trim()
          : existing.auctionReferenceNo,
      auctionDate:
        typeof req.body?.auctionDate === 'string'
          ? req.body.auctionDate.trim()
          : existing.auctionDate,
      closingDate:
        typeof req.body?.closingDate === 'string'
          ? req.body.closingDate.trim()
          : existing.closingDate,
      location:
        typeof req.body?.location === 'string' ? req.body.location.trim() : existing.location,
      lots: Array.isArray(req.body?.lots) ? (req.body.lots as ExtractedCatalogueLot[]) : existing.lots,
    });

    res.json({ catalogue: updated });
  }
);

catalogueRouter.post(
  '/admin/catalogues/:id/approve',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const id = String(req.params.id || '').trim();
    const existing = await store.findCatalogueById(id);
    if (!existing) {
      res.status(404).json({ message: 'Catalogue import record not found.' });
      return;
    }

    const auctionTitle = String(req.body?.auctionTitle ?? existing.auctionTitle).trim();
    const companyName = String(req.body?.companyName ?? existing.companyName).trim();
    const auctionReferenceNo = String(
      req.body?.auctionReferenceNo ?? existing.auctionReferenceNo
    ).trim();
    const headerAuctionDate = String(req.body?.auctionDate ?? existing.auctionDate).trim();
    const headerClosingDate = String(req.body?.closingDate ?? existing.closingDate).trim();
    const headerLocation = String(req.body?.location ?? existing.location).trim();
    const publishStatus: 'upcoming' | 'live' =
      req.body?.publishStatus === 'live' ? 'live' : 'upcoming';

    const lotsInput: ExtractedCatalogueLot[] = Array.isArray(req.body?.lots)
      ? req.body.lots
      : existing.lots;

    const selectedLots = lotsInput.filter((l) => l.include !== false);
    if (selectedLots.length === 0) {
      res.status(400).json({ message: 'Select at least one lot to approve and publish.' });
      return;
    }

    const publishedLots: AuctionLot[] = [];
    for (let idx = 0; idx < selectedLots.length; idx++) {
      const lot = selectedLots[idx];
      const cat =
        INDUSTRIAL_CATEGORIES.find((c) => c.slug === lot.categorySlug) ||
        INDUSTRIAL_CATEGORIES[0];

      const lotNumber = lot.lotNumber?.trim() || `LOT-${idx + 1}`;
      const refPrefix = auctionReferenceNo || existing.id.toUpperCase();
      const lotCode = `${refPrefix}-${lotNumber}`.replace(/\s+/g, '-').slice(0, 36);
      const startPrice =
        lot.startingPrice && lot.startingPrice > 0 ? Math.round(lot.startingPrice) : 0;
      const emdVal = lot.emdAmount && lot.emdAmount >= 0 ? Math.round(lot.emdAmount) : 0;

      const createdLot: AuctionLot = {
        id: `lot-cat-${Date.now()}-${idx}`,
        auctionCode: lotCode,
        title:
          lot.title?.trim() ||
          lot.materialDescription?.trim().slice(0, 90) ||
          `${auctionTitle || 'Official Catalogue'} (${lotNumber})`,
        categorySlug: cat.slug,
        categoryName: cat.name,
        auctionFormat: 'Forward Auction (FA)',
        sellerId: 'admin-1',
        sellerName: companyName || 'GLOBAL E-AUCTION Client Mandate',
        sellerVerified: true,
        description:
          lot.materialDescription?.trim() ||
          `Official lot ${lotNumber} from ${auctionTitle || existing.originalFileName}.`,
        specifications: [
          { label: 'Auction Title', value: auctionTitle || existing.originalFileName },
          { label: 'Catalogue Ref', value: auctionReferenceNo || 'Per Official Catalogue' },
          { label: 'Lot Number', value: lotNumber },
          { label: 'Original Document', value: existing.originalFileName },
        ],
        quantity: lot.quantity && lot.quantity > 0 ? lot.quantity : 1,
        unit: lot.unit?.trim() || 'Lot',
        location: lot.location?.trim() || headerLocation || 'Location per Official Catalogue',
        inspectionDetails: 'As specified in the attached official auction catalogue.',
        startingPrice: startPrice,
        currentBid: startPrice,
        minIncrement: lot.minIncrement && lot.minIncrement > 0 ? lot.minIncrement : 5000,
        preBidEmd: emdVal,
        gstPercent: lot.gstPercent !== null && lot.gstPercent !== undefined ? lot.gstPercent : 18,
        tcsPercent: 1,
        hsnCode: lot.hsnCode?.trim() || 'As per Catalogue',
        startDate: normalizeIsoDate(lot.auctionDate || headerAuctionDate, 48),
        closingDate: normalizeIsoDate(lot.closingDate || headerClosingDate, 72),
        status: publishStatus,
        featured: idx === 0,
        imageUrl: '',
        visualMotif: cat.motif,
        bidHistory: [],
        terms: [
          `Governed by official auction catalogue ${existing.originalFileName} (${auctionReferenceNo || 'Official Mandate'}).`,
          'Download the original catalogue file for complete inspection schedules, EMD banking coordinates, and STC clauses.',
        ],
        totalBids: 0,
        registeredBidders: 0,
        isSampleData: false,
        lotNumber,
        catalogueImportId: existing.id,
        catalogueFileUrl: existing.fileUrl,
        catalogueFileName: existing.originalFileName,
      };

      await store.createAuction(createdLot);
      publishedLots.push(createdLot);
    }

    const updatedCatalogue = await store.updateCatalogue(id, {
      auctionTitle,
      companyName,
      auctionReferenceNo,
      auctionDate: headerAuctionDate,
      closingDate: headerClosingDate,
      location: headerLocation,
      lots: lotsInput,
      status: 'approved',
      publishedLotIds: publishedLots.map((l) => l.id),
      approvedAt: new Date().toISOString(),
    });

    res.json({
      catalogue: updatedCatalogue,
      publishedLots,
    });
  }
);

catalogueRouter.get('/catalogues/:id/download', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const catalogue = await store.findCatalogueById(id);
  if (!catalogue) {
    res.status(404).json({ message: 'Original catalogue file not found.' });
    return;
  }

  const filePath = path.resolve(CATALOGUES_DIR, catalogue.storedFileName);
  if (!filePath.startsWith(CATALOGUES_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ message: 'Stored catalogue binary not found on disk.' });
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.download(filePath, catalogue.originalFileName);
});

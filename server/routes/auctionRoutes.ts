import express from 'express';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { store } from '../db/store';
import { INDUSTRIAL_CATEGORIES } from '../../src/data/categories';
import type { AuctionFormat, AuctionLot, AuctionStatus } from '../../src/types';

export const auctionRouter = express.Router();

const OFFICIAL_FORMATS = new Set<AuctionFormat>([
  'Forward Auction (FA)',
  'Reverse Auction (RA)',
  'Rank Auction',
  'Sealed E-Tender',
  'E-Property / SARFAESI',
]);

auctionRouter.get('/auctions', async (_req, res) => {
  const auctions = await store.listAuctions();
  const emdRecords = await store.listEmdRecords();
  const transactions = await store.listTransactions();
  res.json({ auctions, emdRecords, transactions });
});

auctionRouter.post('/auctions', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const user = await store.findUserById(req.authUser.sub);
  if (!user) {
    res.status(401).json({ message: 'Account not found.' });
    return;
  }

  const title = String(req.body?.title || '').trim();
  const categorySlug = String(req.body?.categorySlug || 'machinery').trim().toLowerCase();
  const matchedCat =
    INDUSTRIAL_CATEGORIES.find((c) => c.slug === categorySlug) || INDUSTRIAL_CATEGORIES[0];
  const rawFormat = String(req.body?.auctionFormat || 'Forward Auction (FA)') as AuctionFormat;
  const auctionFormat: AuctionFormat = OFFICIAL_FORMATS.has(rawFormat)
    ? rawFormat
    : 'Forward Auction (FA)';

  const startingPrice = Math.max(1000, Number(req.body?.startingPrice || 0));
  const minIncrement = Math.max(500, Number(req.body?.minIncrement || 5000));
  const preBidEmd = Math.max(1000, Number(req.body?.preBidEmd || 25000));
  const quantity = Math.max(1, Number(req.body?.quantity || 1));
  const unit = String(req.body?.unit || 'Lot').trim();
  const location = String(req.body?.location || `${user.city}, ${user.state}`).trim();
  const inspectionDetails = String(
    req.body?.inspectionDetails || 'Mon–Fri 10:00 AM – 4:30 PM with prior confirmation.'
  ).trim();
  const description = String(req.body?.description || '').trim();
  const hsnCode = String(req.body?.hsnCode || '8458').trim();
  const startDate = String(req.body?.startDate || new Date(Date.now() + 48 * 3600 * 1000).toISOString());
  const closingDate = String(
    req.body?.closingDate || new Date(Date.now() + 72 * 3600 * 1000).toISOString()
  );

  if (!title || !description) {
    res.status(400).json({ message: 'Auction title and material description are required.' });
    return;
  }

  const existing = await store.listAuctions();
  const seq = 210 + existing.length;
  const status: AuctionStatus =
    req.authUser.role === 'admin' && req.body?.status === 'upcoming'
      ? 'upcoming'
      : 'pending_approval';

  const created: AuctionLot = {
    id: `lot-${Date.now()}`,
    auctionCode: `GEA-AUC-2026-${seq}`,
    title,
    categorySlug: matchedCat.slug,
    categoryName: matchedCat.name,
    auctionFormat,
    sellerId: user.id,
    sellerName: user.companyName,
    sellerVerified: user.status === 'verified',
    description,
    specifications: Array.isArray(req.body?.specifications) ? req.body.specifications : [],
    quantity,
    unit,
    location,
    inspectionDetails,
    startingPrice,
    currentBid: startingPrice,
    minIncrement,
    preBidEmd,
    gstPercent: Number(req.body?.gstPercent ?? 18),
    tcsPercent: Number(req.body?.tcsPercent ?? 1),
    hsnCode,
    startDate,
    closingDate,
    status,
    featured: false,
    imageUrl: typeof req.body?.imageUrl === 'string' ? req.body.imageUrl : '',
    visualMotif: matchedCat.motif,
    bidHistory: [],
    terms: [
      'Official Global E-Auction Private Limited event governed by auction-specific Special Terms & Conditions (STC).',
      'Pre-bid EMD deposit and auction registration required prior to participation.',
    ],
    totalBids: 0,
    registeredBidders: 0,
    isSampleData: false,
  };

  await store.createAuction(created);
  res.status(201).json({ auction: created });
});

auctionRouter.patch(
  '/auctions/:id/status',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const id = String(req.params.id || '').trim();
    const nextStatus = String(req.body?.status || '') as AuctionStatus;
    if (!['live', 'upcoming', 'completed', 'pending_approval'].includes(nextStatus)) {
      res.status(400).json({ message: 'Invalid auction status.' });
      return;
    }

    const updated = await store.updateAuction(id, { status: nextStatus });
    if (!updated) {
      res.status(404).json({ message: 'Auction lot not found.' });
      return;
    }
    res.json({ auction: updated });
  }
);

auctionRouter.delete(
  '/auctions/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const id = String(req.params.id || '').trim();
    const deleted = await store.deleteAuction(id);
    if (!deleted) {
      res.status(404).json({ message: 'Auction lot not found.' });
      return;
    }
    res.json({ ok: true });
  }
);

auctionRouter.post('/auctions/:id/register', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const id = String(req.params.id || '').trim();
  const lot = await store.findAuctionById(id);
  if (!lot) {
    res.status(404).json({ message: 'Auction lot not found.' });
    return;
  }
  const user = await store.findUserById(req.authUser.sub);
  if (!user) {
    res.status(401).json({ message: 'User account not found.' });
    return;
  }

  const updated = await store.updateAuction(id, {
    registeredBidders: (lot.registeredBidders || 0) + 1,
  });

  const emdRecord = await store.addEmdRecord({
    id: `emd-${Date.now()}`,
    referenceNo: `GEA-EMD-${Math.floor(1000 + Math.random() * 9000)}`,
    userId: user.id,
    companyName: user.companyName,
    auctionId: lot.id,
    auctionCode: lot.auctionCode,
    auctionTitle: lot.title,
    amount: lot.preBidEmd,
    paymentMode: 'NEFT / RTGS',
    status: 'Pending',
    date: new Date().toISOString(),
    isDemo: false,
  });

  res.status(201).json({ auction: updated, emdRecord });
});

auctionRouter.post('/auctions/:id/bids', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const id = String(req.params.id || '').trim();
  const amount = Number(req.body?.amount || 0);
  const lot = await store.findAuctionById(id);
  if (!lot) {
    res.status(404).json({ message: 'Auction lot not found.' });
    return;
  }
  if (lot.status !== 'live') {
    res.status(400).json({ message: 'Bidding is only open on verified live official auctions.' });
    return;
  }
  const minRequired = lot.currentBid + lot.minIncrement;
  if (!Number.isFinite(amount) || amount < minRequired) {
    res.status(400).json({
      message: `Minimum required bid is ₹${minRequired.toLocaleString('en-IN')}.`,
    });
    return;
  }

  const user = await store.findUserById(req.authUser.sub);
  if (!user) {
    res.status(401).json({ message: 'User account not found.' });
    return;
  }

  const entry = {
    id: `bid-${Date.now()}`,
    auctionId: lot.id,
    bidderId: user.id,
    bidderCompany: user.companyName,
    bidderCode: `BID-${user.id.slice(-4).toUpperCase()}`,
    amount: Math.round(amount),
    timestamp: new Date().toISOString(),
    isDemo: false,
  };

  const updated = await store.updateAuction(id, {
    currentBid: entry.amount,
    totalBids: (lot.totalBids || 0) + 1,
    bidHistory: [entry, ...(lot.bidHistory || [])],
  });

  res.status(201).json({ auction: updated, bid: entry });
});

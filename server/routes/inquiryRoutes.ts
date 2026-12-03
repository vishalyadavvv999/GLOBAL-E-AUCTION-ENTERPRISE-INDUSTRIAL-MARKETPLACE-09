import express from 'express';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { store } from '../db/store';
import type { ProductInquiry } from '../../src/types';

export const inquiryRouter = express.Router();

inquiryRouter.post('/inquiries', optionalAuth, async (req: AuthenticatedRequest, res) => {
  const listingId = String(req.body?.listingId || '').trim();
  const listing = await store.findListingById(listingId);
  if (!listing) {
    res.status(404).json({ message: 'Listing not found for inquiry.' });
    return;
  }

  const senderUser = req.authUser ? await store.findUserById(req.authUser.sub) : null;

  const buyerName = String(req.body?.buyerName || senderUser?.name || '').trim();
  const buyerCompany = String(
    req.body?.buyerCompany || senderUser?.companyName || 'Direct Industrial Buyer'
  ).trim();
  const buyerPhone = String(req.body?.buyerPhone || senderUser?.phone || '').trim();
  const buyerEmail = String(req.body?.buyerEmail || senderUser?.email || '').trim();
  const quantityRequired = String(req.body?.quantityRequired || '').trim();
  const offerPrice = req.body?.offerPrice ? Number(req.body.offerPrice) : undefined;
  const message = String(req.body?.message || '').trim();

  if (!buyerName || !buyerPhone || !buyerEmail || !message) {
    res.status(400).json({
      message: 'Please include your name, phone, email, and inquiry message.',
    });
    return;
  }

  const inquiry: ProductInquiry = {
    id: `inq-${Date.now()}`,
    listingId: listing.id,
    listingCode: listing.listingCode,
    listingTitle: listing.title,
    sellerId: listing.sellerId,
    sellerCompany: listing.sellerCompany,
    buyerId: senderUser?.id || `guest-${Date.now()}`,
    buyerName,
    buyerCompany,
    buyerPhone,
    buyerEmail,
    quantityRequired: quantityRequired || undefined,
    offerPrice: offerPrice && Number.isFinite(offerPrice) ? offerPrice : undefined,
    message,
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  await store.createInquiry(inquiry);
  res.status(201).json({ inquiry });
});

inquiryRouter.get('/inquiries/sent', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const all = await store.listInquiries();
  const mine = all.filter(
    (inq) =>
      inq.buyerId === req.authUser!.sub ||
      inq.buyerEmail.toLowerCase() === req.authUser!.email.toLowerCase()
  );
  res.json({ inquiries: mine });
});

inquiryRouter.get('/inquiries/received', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const all = await store.listInquiries();
  const received =
    req.authUser.role === 'admin'
      ? all
      : all.filter((inq) => inq.sellerId === req.authUser!.sub);
  res.json({ inquiries: received });
});

inquiryRouter.patch('/inquiries/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const existing = await store.findInquiryById(id);
  if (!existing) {
    res.status(404).json({ message: 'Inquiry not found.' });
    return;
  }

  if (existing.sellerId !== req.authUser.sub && req.authUser.role !== 'admin') {
    res.status(403).json({ message: 'Only the seller or admin can respond to this inquiry.' });
    return;
  }

  const replyMessage =
    typeof req.body?.replyMessage === 'string' ? req.body.replyMessage.trim() : existing.replyMessage;
  const status =
    req.body?.status === 'new' ||
    req.body?.status === 'replied' ||
    req.body?.status === 'closed'
      ? req.body.status
      : replyMessage
      ? 'replied'
      : existing.status;

  const updated = await store.updateInquiry(id, { replyMessage, status });
  res.json({ inquiry: updated });
});

import express from 'express';
import { randomUUID } from 'node:crypto';
import {
  type AuthenticatedRequest,
  getActiveSessionUser,
  hasStaffPermission,
  optionalAuth,
  requireAuth,
} from '../middleware/auth.ts';
import { store } from '../db/store.ts';
import type { EnquiryFollowUp, ProductInquiry } from '../../src/types/index.ts';

export const inquiryRouter = express.Router();

inquiryRouter.post('/inquiries', optionalAuth, async (req: AuthenticatedRequest, res) => {
  const listingId = String(req.body?.listingId || '').trim();
  const listing = await store.findListingById(listingId);
  if (!listing || listing.isDeleted || listing.status !== 'active' ||
      (listing.moderationStatus || 'approved') !== 'approved' ||
      (listing.expiresAt && Date.parse(listing.expiresAt) <= Date.now())) {
    res.status(404).json({ message: 'Listing not found for inquiry.' });
    return;
  }

  const senderUser = await getActiveSessionUser(req);
  if (req.authUser && !senderUser) {
    res.status(403).json({ message: 'This account cannot send enquiries.' });
    return;
  }

  const buyerName = String(req.body?.buyerName || senderUser?.name || '').trim().slice(0, 100);
  const buyerCompany = String(
    req.body?.buyerCompany || senderUser?.companyName || 'Direct Industrial Buyer'
  ).trim();
  const buyerPhone = String(req.body?.buyerPhone || senderUser?.phone || '').trim().slice(0, 32);
  const buyerEmail = String(req.body?.buyerEmail || senderUser?.email || '').trim().slice(0, 160);
  const quantityRequired = String(req.body?.quantityRequired || '').trim().slice(0, 100);
  const offerPrice = req.body?.offerPrice ? Number(req.body.offerPrice) : undefined;
  const message = String(req.body?.message || '').trim().slice(0, 2000);

  if (!buyerName || !buyerPhone || !buyerEmail || !message) {
    res.status(400).json({
      message: 'Please include your name, phone, email, and inquiry message.',
    });
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail) || !/^\d{8,15}$/.test(buyerPhone.replace(/[^0-9]/g, '')) ||
      !/^[+0-9() .-]+$/.test(buyerPhone)) {
    res.status(400).json({ message: 'Enter a valid email address and a phone number with 8 to 15 digits.' });
    return;
  }

  const inquiry: ProductInquiry = {
    id: `inq-${randomUUID()}`,
    listingId: listing.id,
    listingCode: listing.listingCode,
    listingTitle: listing.title,
    sellerId: listing.sellerId,
    sellerCompany: listing.sellerCompany,
    buyerId: senderUser?.id || `guest-${randomUUID()}`,
    buyerName,
    buyerCompany,
    buyerPhone,
    buyerEmail,
    quantityRequired: quantityRequired || undefined,
    offerPrice: offerPrice && Number.isFinite(offerPrice) ? offerPrice : undefined,
    message,
    status: 'new',
    sourceModule:
      listing.listingType === 'scrap'
        ? 'scrap'
        : listing.listingType === 'machinery'
        ? 'machinery'
        : 'marketplace',
    followUps: [],
    createdAt: new Date().toISOString(),
  };

  await store.createInquiry(inquiry);

  await store.createNotification({
    recipientUserId: listing.sellerId,
    title: `New Buyer Enquiry: ${listing.listingCode}`,
    message: `${buyerCompany} (${buyerName}) enquired about "${listing.title}": ${message.slice(0, 120)}`,
    type: 'inquiry',
    targetRoute: '/dashboard/seller?tab=inquiries',
    listingId: listing.id,
    entityType: 'enquiry',
    entityId: inquiry.id,
  });

  await store.createNotification({
    recipientRoles: ['admin', 'support_staff'],
    title: `Marketplace Enquiry Received (${listing.listingCode})`,
    message: `${buyerCompany} -> ${listing.sellerCompany} for "${listing.title}".`,
    type: 'inquiry',
    targetRoute: '/dashboard/admin?tab=enquiries_hub',
    listingId: listing.id,
    entityType: 'enquiry',
    entityId: inquiry.id,
  });

  res.status(201).json({ inquiry });
});

inquiryRouter.get('/inquiries/sent', requireAuth, async (req: AuthenticatedRequest, res) => {
  const viewer = await getActiveSessionUser(req);
  if (!viewer) { res.sendStatus(403); return; }
  const items = await store.listInquiries();
  res.set('Cache-Control', 'private, no-store').json({ inquiries: items.filter((item) => item.buyerId === viewer.id) });
});

inquiryRouter.get('/inquiries/received', requireAuth, async (req: AuthenticatedRequest, res) => {
  const viewer = await getActiveSessionUser(req);
  if (!viewer) { res.sendStatus(403); return; }
  const items = await store.listInquiries();
  const canManage = hasStaffPermission(viewer, 'manage_enquiries');
  res.set('Cache-Control', 'private, no-store').json({ inquiries: items.filter((item) => canManage || item.sellerId === viewer.id) });
});

inquiryRouter.patch('/inquiries/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const viewer = await getActiveSessionUser(req);
  if (!viewer) { res.sendStatus(403); return; }

  const id = String(req.params.id || '').trim();
  const existing = await store.findInquiryById(id);
  if (!existing) {
    res.status(404).json({ message: 'Inquiry not found.' });
    return;
  }

  const staff = hasStaffPermission(viewer, 'manage_enquiries');
  if (existing.sellerId !== viewer.id && !staff) {
    res.status(403).json({ message: 'Only the seller or authorized staff can respond to this inquiry.' });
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

  let followUps = existing.followUps || [];
  if (typeof req.body?.replyMessage === 'string' && req.body.replyMessage.trim()) {
    const actor = await store.findUserById(viewer.id);
    const fup: EnquiryFollowUp = {
      id: `fup-${Date.now()}`,
      actorId: viewer.id,
      actorName: actor?.name || viewer.email,
      actorRole: viewer.role,
      note: req.body.replyMessage.trim().slice(0, 1200),
      statusAfter: status,
      createdAt: new Date().toISOString(),
    };
    followUps = [...followUps, fup];
  }

  const updated = await store.updateInquiry(id, { replyMessage, status, followUps });

  if (
    existing.buyerId &&
    !existing.buyerId.startsWith('guest-') &&
    typeof req.body?.replyMessage === 'string' &&
    req.body.replyMessage.trim()
  ) {
    await store.createNotification({
      recipientUserId: existing.buyerId,
      title: `Seller Reply: ${existing.listingCode}`,
      message: `${existing.sellerCompany} replied to your enquiry for "${existing.listingTitle}": ${req.body.replyMessage.trim().slice(0, 120)}`,
      type: 'seller_response',
      targetRoute: '/dashboard/buyer?tab=sent_inquiries',
      listingId: existing.listingId,
      entityType: 'enquiry',
      entityId: existing.id,
    });
  }

  res.json({ inquiry: updated });
});

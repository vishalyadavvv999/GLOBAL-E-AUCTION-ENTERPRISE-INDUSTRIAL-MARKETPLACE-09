import express from 'express';
import { ENV } from '../config/env.ts';
import {
  type AuthenticatedRequest,
  ROLE_DEFAULT_PERMISSIONS,
  clearSessionCookie,
  hashPassword,
  isStaffRole,
  optionalAuth,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../middleware/auth.ts';
import { sanitizeUser, store } from '../db/store.ts';
import type { ActivityLog, SellerPublicProfile, UserRole } from '../../src/types/index.ts';

export const authRouter = express.Router();

authRouter.post('/auth/register', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const companyName = String(req.body?.companyName || '').trim();
    const gstin = String(req.body?.gstin || '').trim().toUpperCase();
    const pan = String(req.body?.pan || '').trim().toUpperCase();
    const city = String(req.body?.city || '').trim();
    const state = String(req.body?.state || '').trim();
    const password = String(req.body?.password || '');
    const rawRole = String(req.body?.role || 'buyer').toLowerCase();
    const role: 'buyer' | 'seller' | 'both' =
      rawRole === 'seller' ? 'seller' : rawRole === 'both' ? 'both' : 'buyer';
    const businessType = String(
      req.body?.businessType ||
        (role === 'both'
          ? 'Integrated Industrial Buyer & Seller'
          : role === 'seller'
          ? 'Industrial Machinery & Scrap Supplier'
          : 'Industrial Raw Material & Machinery Buyer')
    ).trim();

    if (!name || !email || !phone || !companyName || !city || !state) {
      res.status(400).json({ message: 'All required business registration fields must be provided.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ message: 'Please enter a valid corporate email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await store.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ message: 'An account with this email address already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const created = await store.createUser({
      id: `${role}-${Date.now()}`,
      name,
      email,
      phone,
      companyName,
      gstin,
      pan,
      city,
      state,
      role,
      status: 'pending',
      verificationStatus: 'unverified',
      subscriptionPlanId: 'plan-free',
      subscriptionPlanName: 'Free Seller Plan',
      joinedDate: new Date().toISOString().slice(0, 10),
      emdBalance: 0,
      businessType,
      yearEstablished: String(new Date().getFullYear()),
      aboutCompany: `${companyName} based in ${city}, ${state}. Registered on Global E-Auction Free Industrial Marketplace.`,
      categoriesHandled: [],
      passwordHash: hash,
      passwordSalt: salt,
    });

    await store.logActivity({
      actorId: created.id,
      actorName: created.companyName,
      actorRole: created.role,
      action: 'USER_REGISTERED',
      entityType: 'user',
      entityId: created.id,
      details: `Registered ${created.role} account for ${created.companyName} (${created.city}, ${created.state}).`,
    });

    const session = signSessionToken(created);
    setSessionCookie(req, res, session.token);
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      user: sanitizeUser(created),
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
});

authRouter.post('/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const user = await store.findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ message: 'This corporate account has been suspended by administration.' });
      return;
    }

    const session = signSessionToken(user);
    setSessionCookie(req, res, session.token);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      user: sanitizeUser(user),
    });
  } catch {
    res.status(500).json({ message: 'Unable to sign in right now.' });
  }
});

authRouter.post('/auth/demo-role', async (req, res) => {
  if (!ENV.allowDemoAuth) {
    res.status(403).json({ message: 'Demo quick sign-in is disabled in this environment.' });
    return;
  }
  const requestedRole = String(req.body?.role || 'buyer').trim() as UserRole;
  const validRoles = new Set<string>(Object.keys(ROLE_DEFAULT_PERMISSIONS));
  if (!validRoles.has(requestedRole)) {
    res.status(400).json({ message: 'Invalid portal role requested.' });
    return;
  }
  const users = await store.listUsers();
  const matched =
    users.find((u) => u.role === requestedRole && u.status === 'verified') ||
    users.find((u) => u.role === requestedRole && u.status !== 'suspended');

  if (!matched) {
    res.status(404).json({ message: 'No active account found for the requested role.' });
    return;
  }

  const session = signSessionToken(matched);
  setSessionCookie(req, res, session.token);
  res.json({
    token: session.token,
    expiresAt: session.expiresAt,
    user: sanitizeUser(matched),
  });
});

authRouter.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

authRouter.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Not authenticated.' });
    return;
  }
  const user = await store.findUserById(req.authUser.sub);
  if (!user) {
    res.status(401).json({ message: 'Account no longer exists.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

authRouter.put('/users/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const allowedUpdates: Record<string, unknown> = {};
  const stringFields = [
    'name',
    'phone',
    'companyName',
    'city',
    'state',
    'gstin',
    'pan',
    'businessType',
    'yearEstablished',
    'aboutCompany',
  ] as const;

  for (const field of stringFields) {
    if (typeof req.body?.[field] === 'string') {
      const cleaned = req.body[field].trim();
      allowedUpdates[field] =
        field === 'gstin' || field === 'pan' ? cleaned.toUpperCase() : cleaned;
    }
  }
  if (Array.isArray(req.body?.categoriesHandled)) {
    allowedUpdates.categoriesHandled = req.body.categoriesHandled
      .map((c: unknown) => String(c).trim())
      .filter(Boolean)
      .slice(0, 16);
  }
  const privacyUpdates: {
    showPhonePublicly?: boolean;
    showEmailPublicly?: boolean;
    allowWhatsappContact?: boolean;
  } = {};
  if (typeof req.body?.showPhonePublicly === 'boolean') {
    allowedUpdates.showPhonePublicly = req.body.showPhonePublicly;
    privacyUpdates.showPhonePublicly = req.body.showPhonePublicly;
  }
  if (typeof req.body?.showEmailPublicly === 'boolean') {
    allowedUpdates.showEmailPublicly = req.body.showEmailPublicly;
    privacyUpdates.showEmailPublicly = req.body.showEmailPublicly;
  }
  if (typeof req.body?.allowWhatsappContact === 'boolean') {
    allowedUpdates.allowWhatsappContact = req.body.allowWhatsappContact;
    privacyUpdates.allowWhatsappContact = req.body.allowWhatsappContact;
  }

  const currentAccount = await store.findUserById(req.authUser.sub);
  if (!currentAccount) {
    res.status(404).json({ message: 'User profile not found.' });
    return;
  }

  // Roles are strictly governed by registration or Super Admin assignment; reject self-escalation attempts
  if (typeof req.body?.role === 'string' && req.body.role !== currentAccount.role) {
    res.status(403).json({
      message: 'Account role cannot be changed from profile settings. Contact Super Admin for role updates.',
    });
    return;
  }

  const updated = await store.updateUser(req.authUser.sub, allowedUpdates);
  if (!updated) {
    res.status(404).json({ message: 'User profile not found.' });
    return;
  }

  if (Object.keys(privacyUpdates).length > 0) {
    await store.syncSellerPrivacyOnListings(req.authUser.sub, privacyUpdates);
  }

  await store.logActivity({
    actorId: updated.id,
    actorName: updated.companyName || updated.name,
    actorRole: updated.role,
    action: 'USER_PROFILE_UPDATED',
    entityType: 'user',
    entityId: updated.id,
    details: `Updated business profile & compliance details${updated.gstin ? ` (GSTIN: ${updated.gstin})` : ''}${updated.pan ? ` (PAN: ${updated.pan})` : ''}.`,
  });

  res.json({ user: sanitizeUser(updated) });
});

authRouter.put('/users/bank-account', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const user = await store.findUserById(req.authUser.sub);
  if (!user) {
    res.status(404).json({ message: 'Account not found.' });
    return;
  }
  if (user.role !== 'seller' && user.role !== 'both' && user.role !== 'admin') {
    res.status(403).json({
      message: 'Bank payout accounts can only be configured by Seller or Buyer + Seller accounts.',
    });
    return;
  }

  const accountHolderName = String(req.body?.accountHolderName || '').trim().slice(0, 120);
  const bankName = String(req.body?.bankName || '').trim().slice(0, 120);
  const rawAcct = String(req.body?.accountNumber || '').replace(/\s+/g, '');
  const ifscCode = String(req.body?.ifscCode || '').trim().toUpperCase().slice(0, 16);
  const branchName = String(req.body?.branchName || '').trim().slice(0, 120);
  const accountType = req.body?.accountType === 'savings' ? 'savings' : 'current';
  const upiId = String(req.body?.upiId || '').trim().slice(0, 80);

  if (accountHolderName.length < 3 || bankName.length < 3) {
    res.status(400).json({ message: 'Valid account holder name and bank name are required.' });
    return;
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
    res.status(400).json({
      message: 'Please enter a valid 11-character Indian IFSC code (e.g., HDFC0001234).',
    });
    return;
  }

  let finalAccountNumber = rawAcct || user.bankAccount?.accountNumber || '';
  if (!finalAccountNumber || !/^\d{9,18}$/.test(finalAccountNumber)) {
    res.status(400).json({ message: 'Bank account number must be 9 to 18 digits.' });
    return;
  }

  const bankAccount = {
    accountHolderName,
    bankName,
    accountNumber: finalAccountNumber,
    accountNumberMasked: `••••${finalAccountNumber.slice(-4)}`,
    ifscCode,
    branchName,
    accountType,
    upiId,
    verified: Boolean(user.verificationStatus === 'approved' || user.status === 'verified'),
    updatedAt: new Date().toISOString(),
  } as const;

  const updated = await store.updateUser(user.id, { bankAccount: { ...bankAccount } });
  if (!updated) {
    res.status(404).json({ message: 'Account not found.' });
    return;
  }

  await store.logActivity({
    actorId: updated.id,
    actorName: updated.companyName || updated.name,
    actorRole: updated.role,
    action: 'BANK_ACCOUNT_UPDATED',
    entityType: 'user',
    entityId: updated.id,
    details: `Updated settlement bank account (${bankName} · ${bankAccount.accountNumberMasked} · IFSC ${ifscCode}).`,
  });

  res.json({ user: sanitizeUser(updated) });
});

authRouter.get('/auth/activity', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const userId = req.authUser.sub;
  const user = await store.findUserById(userId);
  if (!user) {
    res.status(404).json({ message: 'Account not found.' });
    return;
  }

  const [
    rawLogs,
    listings,
    inquiries,
    quotations,
    orders,
    auctions,
    emdRecords,
    verifications,
    invoices,
    payouts,
  ] = await Promise.all([
    store.listActivityLogs(500),
    store.listListings(),
    store.listInquiries(),
    store.listQuotations(),
    store.listOrders(),
    store.listAuctions(),
    store.listEmdRecords(),
    store.listVerificationRequests(),
    store.listRevenueTransactions(),
    store.listSellerPayouts(userId),
  ]);

  const directLogs = rawLogs.filter((log) => log.actorId === userId);
  const existingKeys = new Set(
    directLogs.map((l) => `${l.entityType}:${l.entityId}:${l.action}`)
  );
  const synthesized: ActivityLog[] = [];

  for (const lst of listings) {
    if (
      lst.sellerId === userId &&
      !existingKeys.has(`listing:${lst.listingCode}:LISTING_CREATED`) &&
      !existingKeys.has(`listing:${lst.listingCode}:LISTING_DRAFTED`)
    ) {
      synthesized.push({
        id: `act-lst-${lst.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: lst.status === 'draft' ? 'LISTING_DRAFTED' : 'LISTING_ACTIVE',
        entityType: 'listing',
        entityId: lst.listingCode,
        details: `${lst.status === 'draft' ? 'Draft' : 'Listed'} "${lst.title}" (${lst.quantity} ${lst.unit}) · ₹${lst.price.toLocaleString('en-IN')}.`,
        createdAt: lst.createdAt,
      });
    }
  }

  for (const inq of inquiries) {
    if (inq.buyerId === userId && !existingKeys.has(`enquiry:${inq.id}:INQUIRY_SENT`)) {
      synthesized.push({
        id: `act-inq-${inq.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: 'INQUIRY_SENT',
        entityType: 'enquiry',
        entityId: inq.listingCode,
        details: `Sent inquiry for "${inq.listingTitle}" to ${inq.sellerCompany}.`,
        createdAt: inq.createdAt,
      });
    }
    if (inq.sellerId === userId) {
      synthesized.push({
        id: `act-sinq-${inq.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: inq.status === 'new' ? 'INQUIRY_RECEIVED' : `INQUIRY_${inq.status.toUpperCase()}`,
        entityType: 'enquiry',
        entityId: inq.listingCode,
        details: `${inq.buyerCompany} enquired on "${inq.listingTitle}"${inq.replyMessage ? ' — replied' : ''}.`,
        createdAt: inq.createdAt,
      });
    }
  }

  for (const qt of quotations) {
    if (qt.buyerId === userId && !existingKeys.has(`enquiry:${qt.quoteCode}:QUOTATION_REQUESTED`)) {
      synthesized.push({
        id: `act-qt-${qt.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: 'QUOTATION_REQUESTED',
        entityType: 'enquiry',
        entityId: qt.quoteCode,
        details: `Requested B2B quotation for "${qt.listingTitle}" (${qt.quantity}) · Status: ${qt.status}.`,
        createdAt: qt.updatedAt || qt.createdAt,
      });
    }
    if (qt.sellerId === userId) {
      synthesized.push({
        id: `act-sqt-${qt.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `QUOTATION_${qt.status.toUpperCase()}`,
        entityType: 'enquiry',
        entityId: qt.quoteCode,
        details: `Quote ${qt.quoteCode} for ${qt.buyerCompany} ("${qt.listingTitle}") — ${qt.status}${qt.quotedUnitPrice ? ` @ ₹${qt.quotedUnitPrice.toLocaleString('en-IN')}` : ''}.`,
        createdAt: qt.updatedAt || qt.createdAt,
      });
    }
  }

  for (const ord of orders) {
    if (ord.buyerId === userId && !existingKeys.has(`listing:${ord.orderCode}:ORDER_PLACED`)) {
      synthesized.push({
        id: `act-ord-${ord.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `ORDER_${ord.orderStatus.toUpperCase()}`,
        entityType: 'listing',
        entityId: ord.orderCode,
        details: `Order ${ord.orderCode} for "${ord.listingTitle}" (₹${ord.grandTotalINR.toLocaleString('en-IN')}) — ${ord.orderStatus.replace(/_/g, ' ')}.`,
        createdAt: ord.updatedAt || ord.createdAt,
      });
    }
    if (ord.sellerId === userId) {
      synthesized.push({
        id: `act-sord-${ord.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `SALE_ORDER_${ord.orderStatus.toUpperCase()}`,
        entityType: 'listing',
        entityId: ord.orderCode,
        details: `Sale Order ${ord.orderCode} from ${ord.buyerCompany} for "${ord.listingTitle}" (₹${ord.grandTotalINR.toLocaleString('en-IN')}) — Payment: ${ord.paymentStatus}.`,
        createdAt: ord.updatedAt || ord.createdAt,
      });
    }
  }

  for (const auc of auctions) {
    if (auc.sellerId === userId) {
      synthesized.push({
        id: `act-auc-${auc.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `AUCTION_LOT_${auc.status.toUpperCase()}`,
        entityType: 'auction',
        entityId: auc.auctionCode,
        details: `Auction Lot ${auc.auctionCode}: "${auc.title}" · Current Bid ₹${auc.currentBid.toLocaleString('en-IN')} (${auc.totalBids} bids).`,
        createdAt: auc.startDate,
      });
    }
  }

  for (const emd of emdRecords) {
    if (emd.userId === userId && !existingKeys.has(`emd:${emd.referenceNo}:AUCTION_EMD_REGISTERED`)) {
      synthesized.push({
        id: `act-emd-${emd.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `EMD_${emd.status.toUpperCase()}`,
        entityType: 'emd',
        entityId: emd.referenceNo,
        details: `Pre-Bid EMD ₹${emd.amount.toLocaleString('en-IN')} (${emd.paymentMode}) for ${emd.auctionCode} — ${emd.status}.`,
        createdAt: emd.date,
      });
    }
  }

  for (const pay of payouts) {
    if (!existingKeys.has(`emd:${pay.payoutCode}:PAYOUT_REQUESTED`)) {
      synthesized.push({
        id: `act-pay-${pay.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `PAYOUT_${pay.status.toUpperCase()}`,
        entityType: 'emd',
        entityId: pay.payoutCode,
        details: `Settlement Payout ${pay.payoutCode}: ₹${pay.amountINR.toLocaleString('en-IN')} to ${pay.bankName} (${pay.accountNumberMasked}) — ${pay.status}.`,
        createdAt: pay.settledAt || pay.requestedAt,
      });
    }
  }

  for (const ver of verifications) {
    if (ver.userId === userId) {
      synthesized.push({
        id: `act-ver-${ver.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `KYC_${ver.status.toUpperCase()}`,
        entityType: 'user',
        entityId: ver.gstin,
        details: `Submitted KYC verification packet for ${ver.companyName} (${ver.status}).`,
        createdAt: ver.reviewedAt || ver.submittedAt,
      });
    }
  }

  for (const inv of invoices) {
    if (inv.userId === userId) {
      synthesized.push({
        id: `act-inv-${inv.id}`,
        actorId: userId,
        actorName: user.companyName,
        actorRole: user.role,
        action: `INVOICE_${inv.paymentStatus.toUpperCase()}`,
        entityType: 'emd',
        entityId: inv.invoiceNo,
        details: `${inv.description} · ₹${inv.totalAmountINR.toLocaleString('en-IN')} (${inv.paymentStatus}).`,
        createdAt: inv.verifiedAt || inv.createdAt,
      });
    }
  }

  const combined = [...directLogs, ...synthesized]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 120);

  res.json({ activity: combined });
});

authRouter.get('/sellers/:id', optionalAuth, async (req: AuthenticatedRequest, res) => {
  const sellerId = String(req.params.id || '').trim();
  const user = await store.findUserById(sellerId);
  if (!user) {
    res.status(404).json({ message: 'Seller profile not found.' });
    return;
  }

  const viewer = req.authUser;
  const isOwnerOrAdmin =
    Boolean(viewer) && (isStaffRole(viewer!.role) || viewer!.sub === sellerId);

  const allListings = await store.listListings();
  const sellerListings = allListings
    .filter((l) => {
      if (l.sellerId !== sellerId || l.isDeleted) return false;
      if (!isOwnerOrAdmin) {
        if (l.status !== 'active') return false;
        if ((l.moderationStatus || 'approved') !== 'approved') return false;
        if (l.expiresAt && Date.parse(l.expiresAt) < Date.now()) return false;
      }
      return true;
    })
    .map((l) =>
      isOwnerOrAdmin
        ? l
        : {
            ...l,
            sellerPhone: l.showPhonePublicly === false ? '' : l.sellerPhone,
            sellerEmail: l.showEmailPublicly === false ? '' : l.sellerEmail,
          }
    );

  const profile: SellerPublicProfile = {
    id: user.id,
    name: user.name,
    companyName: user.companyName,
    city: user.city,
    state: user.state,
    phone: isOwnerOrAdmin || user.showPhonePublicly !== false ? user.phone : '',
    email: isOwnerOrAdmin || user.showEmailPublicly !== false ? user.email : '',
    gstin: user.gstin,
    status: user.status,
    verificationStatus:
      user.verificationStatus || (user.status === 'verified' ? 'approved' : 'unverified'),
    isFeaturedProfile: Boolean(user.isFeaturedProfile),
    subscriptionPlanName: user.subscriptionPlanName || 'Free Seller Account',
    joinedDate: user.joinedDate,
    businessType: user.businessType || 'Verified Industrial Supplier',
    yearEstablished: user.yearEstablished || '2016',
    aboutCompany:
      user.aboutCompany ||
      `${user.companyName} offers industrial machinery, scrap lots, and surplus materials from ${user.city}, ${user.state}.`,
    categoriesHandled: user.categoriesHandled || [],
    showPhonePublicly: user.showPhonePublicly !== false,
    showEmailPublicly: user.showEmailPublicly !== false,
    allowWhatsappContact: user.allowWhatsappContact !== false,
  };

  res.json({ seller: profile, listings: sellerListings });
});

authRouter.get('/sellers', async (_req, res) => {
  const [users, allListings] = await Promise.all([store.listUsers(), store.listListings()]);
  const verifiedSellers = users
    .filter((u) => (u.role === 'seller' || u.role === 'both') && u.status === 'verified')
    .sort((a, b) => Number(Boolean(b.isFeaturedProfile)) - Number(Boolean(a.isFeaturedProfile)));

  const sellers = verifiedSellers.map((user) => {
    const activeCount = allListings.filter(
      (l) => l.sellerId === user.id && l.status === 'active'
    ).length;
    return {
      id: user.id,
      name: user.name,
      companyName: user.companyName,
      city: user.city,
      state: user.state,
      gstin: user.gstin ? `${user.gstin.slice(0, 4)}••••${user.gstin.slice(-3)}` : '',
      status: user.status,
      role: user.role,
      isFeaturedProfile: Boolean(user.isFeaturedProfile),
      subscriptionPlanName: user.subscriptionPlanName || 'Free Seller Account',
      joinedDate: user.joinedDate,
      businessType: user.businessType || 'Verified Industrial Supplier',
      yearEstablished: user.yearEstablished || '2016',
      aboutCompany:
        user.aboutCompany ||
        `${user.companyName} offers industrial machinery, scrap lots, and surplus materials from ${user.city}, ${user.state}.`,
      categoriesHandled: user.categoriesHandled || [],
      activeListingsCount: activeCount,
    };
  });

  res.json({ sellers });
});

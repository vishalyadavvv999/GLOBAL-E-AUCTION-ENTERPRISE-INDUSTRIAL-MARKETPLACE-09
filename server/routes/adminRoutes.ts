import { specialistAdminEnabled } from '../middleware/marketplaceAdmin.ts';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  ALL_STAFF_PERMISSIONS,
  isStaffRole,
  type AuthenticatedRequest,
  ROLE_DEFAULT_PERMISSIONS,
  STAFF_ROLES,
  requireAuth,
  requirePermission,
  requireRole,
  requireStaff,
} from '../middleware/auth.ts';
import { sanitizeUser, store } from '../db/store.ts';
import { CATALOGUES_DIR } from './catalogueRoutes.ts';
import type {
  AccountStatus,
  AdminBidEntry,
  Category,
  EmdRecord,
  ListingType,
  UserRole,
  VisualMotif,
} from '../../src/types/index.ts';

export const adminRouter = express.Router();

const ALLOWED_PERMISSIONS = new Set<string>(ALL_STAFF_PERMISSIONS);

adminRouter.get('/settings', async (_req, res) => {
  const settings = await store.getSettings();
  res.json({ settings });
});

adminRouter.put(
  '/admin/settings',
  requireAuth,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res) => {
    const settings = await store.updateSettings(req.body || {});
    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'SETTINGS_UPDATED',
      entityType: 'settings',
      entityId: 'default',
      details: `Updated platform settings (freeLaunchPhase=${settings.freeLaunchPhase}).`,
    });
    res.json({ settings });
  }
);

adminRouter.get(
  '/admin/users',
  requireAuth,
  requirePermission('manage_users'),
  async (_req, res) => {
    const users = await store.listUsers();
    res.json({ users: users.map(sanitizeUser) });
  }
);

adminRouter.patch(
  '/admin/users/:id/status',
  requireAuth,
  requirePermission('manage_users'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const status = String(req.body?.status || '') as AccountStatus;
    if (!['verified', 'pending', 'suspended'].includes(status)) {
      res.status(400).json({ message: 'Invalid user status.' });
      return;
    }
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    const target = await store.findUserById(id);
    if (!target || (req.body?.marketplaceOnly && !['buyer', 'seller', 'both'].includes(target.role))) {
      res.status(404).json({ message: 'Marketplace account not found.' });
      return;
    }
    if (isStaffRole(target.role)) {
      const actor = await store.findUserById(req.authUser!.sub);
      if (actor?.role !== 'admin' || actor.id === target.id) {
        res.status(403).json({ message: 'Staff status changes require a different administrator.' });
        return;
      }
    }
    if (req.body?.marketplaceOnly && !reason) {
      res.status(400).json({ message: 'Enter a reason for the account decision.' });
      return;
    }
    const verificationStatus =
      status === 'verified' ? 'approved' : status === 'suspended' ? 'rejected' : 'pending';
    const updated = await store.updateUser(id, { status, verificationStatus });
    if (!updated) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    await store.syncSellerVerifiedOnListings(id, status === 'verified');
    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: `USER_STATUS_${status.toUpperCase()}`,
      entityType: 'user',
      entityId: updated.id,
      details: `Changed ${updated.companyName} status to ${status}.${reason ? ` Reason: ${reason}` : ''}`,
    });
    await store.createNotification({
      recipientUserId: updated.id,
      title: `Account Status Updated: ${status.toUpperCase()}`,
      message:
        status === 'verified'
          ? `Your corporate account (${updated.companyName}) is now verified for full marketplace & auction access.`
          : `Your account status has been set to "${status}" by Administration.`,
      type: 'approval',
      targetRoute: updated.role === 'buyer' ? '/dashboard/buyer' : '/dashboard/seller',
      entityType: 'user',
      entityId: updated.id,
    });
    res.json({ user: sanitizeUser(updated) });
  }
);

adminRouter.patch(
  '/admin/users/:id/role',
  requireAuth,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const nextRole = String(req.body?.role || '') as UserRole;
    const validRoles = new Set<UserRole>(['buyer', 'seller', 'both', ...STAFF_ROLES]);
    if (!validRoles.has(nextRole)) {
      res.status(400).json({ message: 'Invalid user role.' });
      return;
    }
    if (req.authUser?.sub === id && nextRole !== 'admin') {
      res.status(400).json({ message: 'Administrators cannot remove their own admin role.' });
      return;
    }
    const rawPerms = Array.isArray(req.body?.permissions) ? req.body.permissions : undefined;
    const permissions = rawPerms
      ? rawPerms
          .map((p: unknown) => String(p).trim())
          .filter((p: string) => ALLOWED_PERMISSIONS.has(p))
      : ROLE_DEFAULT_PERMISSIONS[nextRole] || [];

    const updates: Partial<{ role: UserRole; permissions: string[] }> = {
      role: nextRole,
      permissions,
    };

    const updated = await store.updateUser(id, updates);
    if (!updated) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'USER_ROLE_PERMISSIONS_UPDATED',
      entityType: 'user',
      entityId: updated.id,
      details: `Updated ${updated.companyName} role to ${nextRole} with ${permissions.length} permission(s).`,
    });

    res.json({ user: sanitizeUser(updated) });
  }
);

adminRouter.patch(
  '/admin/emd/:id',
  requireAuth,
  requirePermission('verify_emd', 'manage_accounts'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const nextStatus = String(req.body?.status || '') as EmdRecord['status'];
    if (!['Verified', 'Pending', 'Refunded', 'Adjusted'].includes(nextStatus)) {
      res.status(400).json({ message: 'Invalid EMD verification status.' });
      return;
    }
    const notes =
      typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 300) : undefined;
    const updates: Partial<EmdRecord> = { status: nextStatus };
    if (notes !== undefined) {
      updates.notes = notes;
    }

    const updated = await store.updateEmdRecord(id, updates);
    if (!updated) {
      res.status(404).json({ message: 'EMD record not found.' });
      return;
    }

    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: `EMD_${nextStatus.toUpperCase()}`,
      entityType: 'emd',
      entityId: updated.referenceNo,
      details: `${updated.companyName} Pre-Bid EMD (${updated.referenceNo} · ₹${updated.amount.toLocaleString('en-IN')}) marked ${nextStatus}.`,
    });

    await store.createNotification({
      recipientUserId: updated.userId,
      title: `Pre-Bid EMD ${nextStatus}: ${updated.auctionCode}`,
      message: `Your Pre-Bid EMD ${updated.referenceNo} (₹${updated.amount.toLocaleString('en-IN')}) for ${updated.auctionTitle} is now ${nextStatus}.${notes ? ` Note: ${notes}` : ''}`,
      type: 'emd',
      targetRoute: `/auction/${updated.auctionId}`,
      auctionId: updated.auctionId,
      auctionCode: updated.auctionCode,
      entityType: 'emd',
      entityId: updated.id,
    });

    res.json({ emdRecord: updated });
  }
);

adminRouter.get(
  '/admin/bids',
  requireAuth,
  requirePermission('manage_auctions', 'view_reports'),
  async (_req, res) => {
    const auctions = await store.listAuctions();
    const bids: AdminBidEntry[] = [];
    for (const lot of auctions) {
      const sorted = [...(lot.bidHistory || [])].sort((a, b) => b.amount - a.amount);
      const topBidId = sorted[0]?.id;
      for (const bid of lot.bidHistory || []) {
        bids.push({
          ...bid,
          auctionCode: lot.auctionCode,
          auctionTitle: lot.title,
          auctionStatus: lot.status,
          isHighest: bid.id === topBidId,
        });
      }
    }
    bids.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    res.json({ bids });
  }
);

adminRouter.get(
  '/admin/activity-logs',
  requireAuth,
  requirePermission('view_reports', 'manage_users'),
  async (req, res) => {
    const limit = Number(req.query.limit || 200);
    const logs = await store.listActivityLogs(Number.isFinite(limit) ? limit : 200);
    res.json({ logs });
  }
);

adminRouter.get('/admin/marketplace-rfq', requireAuth, requirePermission('manage_enquiries'), async (_req, res, next) => {
  try {
    const [requirements, quotations] = await Promise.all([store.listPurchaseRequirements(), store.listQuotations()]);
    const items = [
      ...requirements.map((item) => ({ id: item.id, kind: 'Buying requirement', title: item.title, company: item.buyerCompany,
        quantity: [item.quantity, item.unit].filter(Boolean).join(' '), status: item.status, date: item.createdAt })),
      ...quotations.map((item) => ({ id: item.id, kind: 'Quotation', title: item.listingTitle, company: item.buyerCompany,
        quantity: item.quantity, status: item.status, date: item.createdAt })),
    ];
    res.set('Cache-Control', 'private, no-store').json({ items: items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date)) });
  } catch (error) { next(error); }
});

adminRouter.get('/admin/marketplace-overview', requireAuth, requireStaff, async (req: AuthenticatedRequest, res, next) => {
  try {
    const actor = await store.findUserById(req.authUser!.sub);
    if (!actor || actor.status === 'suspended' || !isStaffRole(actor.role)) {
      res.status(403).json({ message: 'Authorized marketplace staff access required.' });
      return;
    }
    const permissions = actor.permissions?.length ? actor.permissions : ROLE_DEFAULT_PERMISSIONS[actor.role] || [];
    const allowed = (...required: string[]) => actor.role === 'admin' || required.some((item) => permissions.includes(item));
    const [accounts, listings, business, categories, verifications] = await Promise.all([
      store.listUsers().then((users) => users.filter((user) => ['buyer', 'seller', 'both'].includes(user.role))),
      store.listListings(), store.listBusinessInquiries(), store.listCategories(),
      allowed('manage_users', 'manage_accounts') ? store.listVerificationRequests() : Promise.resolve([]),
    ]);
    const latest = <T,>(rows: T[], date: (item: T) => string) =>
      [...rows].sort((a, b) => (Date.parse(date(b)) || 0) - (Date.parse(date(a)) || 0)).slice(0, 4);
    const pending = [
      ...(allowed('manage_users') ? accounts.filter((item) => item.status === 'pending')
        .map((item) => ({ id: item.id, title: item.companyName || item.name, kind: 'Account', date: item.joinedDate })) : []),
      ...(allowed('moderate_listings') ? listings.filter((item) => item.moderationStatus === 'pending')
        .map((item) => ({ id: item.id, title: item.title, kind: 'Listing', date: item.createdAt })) : []),
      ...verifications.filter((item) => item.status === 'pending')
        .map((item) => ({ id: item.id, title: item.companyName, kind: 'Verification', date: item.submittedAt })),
    ];
    res.set('Cache-Control', 'private, no-store').json({
      totals: { accounts: accounts.length, listings: listings.length, enquiries: business.length, categories: categories.length },
      registrations: allowed('manage_users') ? latest(accounts, (item) => item.joinedDate)
        .map((item) => ({ id: item.id, title: item.companyName || item.name, status: item.role, date: item.joinedDate })) : null,
      listings: allowed('moderate_listings') ? latest(listings, (item) => item.createdAt)
        .map((item) => ({ id: item.id, title: item.title, status: item.moderationStatus || 'approved', date: item.createdAt })) : null,
      enquiries: allowed('manage_enquiries') ? latest(business, (item) => item.createdAt)
        .map((item) => ({ id: item.id, title: item.companyName || item.name, status: item.status, date: item.createdAt })) : null,
      pending: latest(pending, (item) => item.date),
    });
  } catch (error) { next(error); }
});

adminRouter.get(
  '/admin/overview',
  requireAuth,
  requireStaff,
  async (req: AuthenticatedRequest, res) => {
    const actor = req.authUser ? await store.findUserById(req.authUser.sub) : null;
    if (!actor || actor.status === 'suspended' || !isStaffRole(actor.role)) {
      res.status(403).json({ message: 'Authorized enterprise staff access required.' });
      return;
    }

    const [
      users,
      listings,
      inquiries,
      businessInquiries,
      catalogues,
      auctions,
      settings,
      auctionLeads,
      verifications,
      logistics,
      planRequests,
      quotations,
    ] = await Promise.all([
      store.listUsers(),
      store.listListings(),
      store.listInquiries(),
      store.listBusinessInquiries(),
      store.listCatalogues(),
      store.listAuctions(),
      store.getSettings(),
      store.listAuctionLeads(),
      store.listVerificationRequests(),
      store.listLogisticsRequests(),
      store.listPlanRequests(),
      store.listQuotations(),
    ]);

    const businessUsers = users.filter((user) => ['buyer', 'seller', 'both'].includes(user.role));
    const companyNames = (records: typeof users) => new Set(records.map(
      (user) => user.companyName?.trim().replace(/\s+/g, ' ').toLowerCase()
    ).filter(Boolean)).size;
    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const dayMs = 86_400_000;
    const days = Array.from({ length: 90 }, (_, index) => ({
      date: new Date(today - (89 - index) * dayMs).toISOString().slice(0, 10),
      registrations: 0,
      listings: 0,
      enquiries: 0,
      auctions: 0,
    }));
    const daysByDate = new Map(days.map((day) => [day.date, day]));
    function increment(date: string, metric: 'registrations' | 'listings' | 'enquiries' | 'auctions') {
      const timestamp = Date.parse(date);
      if (!Number.isFinite(timestamp) || timestamp > now.getTime()) return;
      const bucket = daysByDate.get(new Date(timestamp).toISOString().slice(0, 10));
      if (bucket) bucket[metric] += 1;
    }
    for (const user of businessUsers) increment(user.joinedDate, 'registrations');
    for (const listing of listings) increment(listing.createdAt, 'listings');
    for (const enquiry of [...inquiries, ...businessInquiries]) increment(enquiry.createdAt, 'enquiries');
    for (const auction of auctions) {
      if (['live', 'completed'].includes(auction.status)) increment(auction.startDate, 'auctions');
    }

    const categoryMap = new Map<string, number>();
    for (const l of listings) {
      categoryMap.set(l.categoryName, (categoryMap.get(l.categoryName) || 0) + 1);
    }

    res.json({
      stats: {
        totalUsers: users.length,
        registeredCompanies: companyNames(businessUsers),
        verifiedCompanies: companyNames(businessUsers.filter(
          (user) => (user.verificationStatus ?? (user.status === 'verified' ? 'approved' : 'unverified')) === 'approved'
            && user.status !== 'suspended'
        )),
        pendingProductApprovals: listings.filter((listing) => listing.moderationStatus === 'pending').length,
        pendingAuctionApprovals: auctions.filter((auction) => auction.status === 'pending_approval').length,
        unreviewedBusinessEnquiries: businessInquiries.filter((enquiry) => enquiry.status === 'new').length,
        pendingUserApprovals: users.filter((user) => user.status === 'pending').length,
        publishedActiveProducts: listings.filter((listing) => listing.status === 'active' &&
          (!listing.moderationStatus || listing.moderationStatus === 'approved') &&
          (!listing.expiresAt || Date.parse(listing.expiresAt) > now.getTime())).length,
        liveAuctionWindows: auctions.filter((auction) => auction.status === 'live' &&
          Date.parse(auction.startDate) <= now.getTime() && Date.parse(auction.closingDate) > now.getTime()).length,
        upcomingAuctionWindows: auctions.filter((auction) => auction.status === 'upcoming' &&
          Date.parse(auction.startDate) > now.getTime()).length,
        buyersCount: users.filter((u) => u.role === 'buyer' || u.role === 'both').length,
        sellersCount: users.filter((u) => u.role === 'seller' || u.role === 'both').length,
        verifiedBusinesses: users.filter(
          (u) => u.status === 'verified' || u.verificationStatus === 'approved'
        ).length,
        activeListings: listings.filter((l) => l.status === 'active').length,
        totalListings: listings.length,
        totalInquiries: inquiries.length + businessInquiries.length,
        productInquiriesCount: inquiries.length,
        businessInquiriesCount: businessInquiries.length,
        cataloguesTotal: catalogues.length,
        auctionSubmissionsPending: listings.filter(
          (l) =>
            l.auctionSubmissionStatus &&
            ['submitted', 'under_review', 'approved'].includes(l.auctionSubmissionStatus)
        ).length,
        totalQuotations: quotations.length,
        upcomingAuctions: auctions.filter((a) => a.status === 'upcoming').length,
        liveAuctions: auctions.filter((a) => a.status === 'live').length,
        completedAuctions: auctions.filter((a) => a.status === 'completed').length,
        auctionLeadsTotal: auctionLeads.length,
        auctionLeadsNew: auctionLeads.filter((l) => l.status === 'New').length,
        pendingVerifications: verifications.filter((v) => v.status === 'pending').length,
        logisticsPending: logistics.filter(
          (r) => r.status === 'New' || r.status === 'Assigned'
        ).length,
        premiumMembers: planRequests.filter((p) => p.status === 'active').length,
      },
      categoryDistribution: Array.from(categoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      })),
      settings,
      activitySeries: days,
    });
  }
);

// ---------- PERSISTED CATEGORY MANAGEMENT ----------
adminRouter.get('/categories', async (_req, res) => {
  const categories = await store.listCategories();
  res.json({ categories });
});

adminRouter.post(
  '/admin/categories',
  requireAuth,
  requirePermission('manage_content', 'manage_catalogues'),
  async (req: AuthenticatedRequest, res) => {
    const name = String(req.body?.name || '').trim();
    const rawSlug = String(req.body?.slug || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (!name || name.length < 2 || !rawSlug) {
      res.status(400).json({ message: 'Category name must be at least 2 characters.' });
      return;
    }

    const existing = await store.listCategories();
    if (existing.some((c) => c.slug === rawSlug)) {
      res.status(409).json({ message: `Category slug "${rawSlug}" already exists.` });
      return;
    }

    const rawType = String(req.body?.listingType || 'machinery') as ListingType;
    const listingType: ListingType = ['scrap', 'machinery', 'equipment', 'surplus'].includes(rawType)
      ? rawType
      : 'machinery';

    const cat: Category = {
      id: `cat-${Date.now()}`,
      slug: rawSlug,
      name,
      primaryGroup: String(req.body?.primaryGroup || 'Industrial Machinery').trim(),
      shortDesc:
        String(req.body?.shortDesc || '').trim() || `Industrial ${name} lots and trade equipment.`,
      hsnChapter: String(req.body?.hsnChapter || '7204 / 8479').trim(),
      lotCount: Math.max(0, Number(req.body?.lotCount || 0)),
      motif: (String(req.body?.motif || 'machinery').trim() || 'machinery') as VisualMotif,
      listingType,
      imageUrl:
        typeof req.body?.imageUrl === 'string' &&
        (req.body.imageUrl.startsWith('/uploads/') ||
          req.body.imageUrl.startsWith('/src/assets/images/'))
          ? req.body.imageUrl.trim()
          : '/src/assets/images/asset_cnc_lathe_1796240690876.jpg',
      featuredSubcategories: Array.isArray(req.body?.featuredSubcategories)
        ? req.body.featuredSubcategories.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [name],
    };

    await store.createCategory(cat);
    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'CATEGORY_CREATED',
      entityType: 'category',
      entityId: cat.slug,
      details: `Created industrial category "${cat.name}" (HSN ${cat.hsnChapter}).`,
    });
    res.status(201).json({ category: cat });
  }
);

adminRouter.patch(
  '/admin/categories/:id',
  requireAuth,
  requirePermission('manage_content', 'manage_catalogues'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const existing = await store.findCategoryById(id);
    if (!existing) {
      res.status(404).json({ message: 'Category not found.' });
      return;
    }

    const updates: Partial<Category> = {};
    if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
      updates.name = req.body.name.trim();
    }
    if (typeof req.body?.primaryGroup === 'string' && req.body.primaryGroup.trim()) {
      updates.primaryGroup = req.body.primaryGroup.trim();
    }
    if (typeof req.body?.shortDesc === 'string') {
      updates.shortDesc = req.body.shortDesc.trim();
    }
    if (typeof req.body?.hsnChapter === 'string') {
      updates.hsnChapter = req.body.hsnChapter.trim();
    }
    if (['scrap', 'machinery', 'equipment', 'surplus'].includes(String(req.body?.listingType || ''))) {
      updates.listingType = req.body.listingType as ListingType;
    }
    if (typeof req.body?.imageUrl === 'string') {
      const img = req.body.imageUrl.trim();
      if (!img || img.startsWith('/uploads/') || img.startsWith('/src/assets/images/')) {
        updates.imageUrl = img;
      }
    }
    if (Array.isArray(req.body?.featuredSubcategories)) {
      updates.featuredSubcategories = req.body.featuredSubcategories
        .map((s: unknown) => String(s).trim())
        .filter(Boolean);
    }

    const updated = await store.updateCategory(id, updates);
    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'CATEGORY_UPDATED',
      entityType: 'category',
      entityId: existing.slug,
      details: `Updated category "${updated?.name || existing.name}".`,
    });
    res.json({ category: updated });
  }
);

adminRouter.delete(
  '/admin/categories/:id',
  requireAuth,
  requirePermission('manage_content', 'manage_catalogues'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const existing = await store.findCategoryById(id);
    if (!existing) {
      res.status(404).json({ message: 'Category not found.' });
      return;
    }
    await store.deleteCategory(id);
    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'CATEGORY_DELETED',
      entityType: 'category',
      entityId: existing.slug,
      details: `Deleted category "${existing.name}" (${existing.slug}).`,
    });
    res.json({ ok: true });
  }
);

// ---------- LISTING REPORTS MODERATION ----------
adminRouter.get(
  '/admin/listing-reports',
  requireAuth,
  requirePermission('moderate_listings', 'manage_enquiries'),
  async (_req, res) => {
    const reports = await store.listListingReports();
    res.json({ reports });
  }
);

adminRouter.patch(
  '/admin/listing-reports/:id',
  requireAuth,
  requirePermission('moderate_listings', 'manage_enquiries'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const existing = await store.findListingReportById(id);
    if (!existing) {
      res.status(404).json({ message: 'Listing report not found.' });
      return;
    }

    const status = String(req.body?.status || existing.status);
    if (!['open', 'reviewed', 'dismissed', 'action_taken'].includes(status)) {
      res.status(400).json({ message: 'Invalid report status.' });
      return;
    }
    const adminNotes =
      typeof req.body?.adminNotes === 'string'
        ? req.body.adminNotes.trim().slice(0, 500)
        : existing.adminNotes;

    if (req.body?.rejectListing === true) {
      await store.updateListing(existing.listingId, {
        moderationStatus: 'rejected',
        moderationNote: adminNotes || `Removed following user report: ${existing.reason}`,
      });
    } else if (req.body?.pauseListing === true) {
      await store.updateListing(existing.listingId, { status: 'paused' });
    }

    const updated = await store.updateListingReport(id, {
      status: status as 'open' | 'reviewed' | 'dismissed' | 'action_taken',
      adminNotes,
      reviewedAt: new Date().toISOString(),
    });

    if (req.body?.rejectListing || req.body?.pauseListing) {
      await store.createNotification({
        recipientUserId: existing.sellerId,
        title: `Listing Moderation Action: ${existing.listingCode}`,
        message: req.body?.rejectListing
          ? `Your listing "${existing.listingTitle}" was rejected after compliance review (${existing.reason}).`
          : `Your listing "${existing.listingTitle}" was paused for review (${existing.reason}).`,
        type: 'approval',
        targetRoute: '/dashboard/seller?tab=my_listings',
        listingId: existing.listingId,
        entityType: 'listing',
        entityId: existing.listingId,
      });
    }

    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'LISTING_REPORT_UPDATED',
      entityType: 'report',
      entityId: existing.listingCode,
      details: `Marked report on ${existing.listingCode} as ${status}${req.body?.rejectListing ? ' and rejected listing' : ''}.`,
    });

    res.json({ report: updated });
  }
);

// ---------- RECYCLE BIN & RESTORE ----------
adminRouter.get(
  '/admin/recycle-bin',
  requireAuth,
  (specialistAdminEnabled ? requirePermission('manage_catalogues', 'manage_auctions', 'moderate_listings') : requirePermission('moderate_listings')),
  async (_req, res) => {
    const [allCatalogues, allAuctions, allListings] = await Promise.all([
      store.listCatalogues({ includeDeleted: true }),
      store.listAuctions({ includeDeleted: true }),
      store.listListings({ includeDeleted: true }),
    ]);

    res.json({
      catalogues: specialistAdminEnabled ? allCatalogues.filter((c) => Boolean(c.isDeleted)) : [],
      auctions: specialistAdminEnabled ? allAuctions.filter((a) => Boolean(a.isDeleted)) : [],
      listings: allListings.filter((l) => Boolean(l.isDeleted)),
    });
  }
);

adminRouter.post(
  '/admin/recycle-bin/restore',
  requireAuth,
  (specialistAdminEnabled ? requirePermission('manage_catalogues', 'manage_auctions', 'moderate_listings') : requirePermission('moderate_listings')),
  async (req: AuthenticatedRequest, res) => {
    const type = String(req.body?.type || '').trim();
    if (!specialistAdminEnabled && ['catalogue', 'auction'].includes(type)) {
      res.status(404).json({ message: 'This administration module is inactive.' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    if (!id || !['catalogue', 'auction', 'listing'].includes(type)) {
      res.status(400).json({ message: 'Provide valid item type and id to restore.' });
      return;
    }

    if (type === 'catalogue') {
      const restored = await store.restoreCatalogue(id);
      if (!restored) {
        res.status(404).json({ message: 'Deleted catalogue not found.' });
        return;
      }
      for (const lotId of restored.publishedLotIds || []) {
        await store.restoreAuction(lotId);
      }
      await store.logActivity({
        actorId: req.authUser?.sub || 'admin',
        actorName: req.authUser?.email || 'Admin',
        actorRole: req.authUser?.role || 'admin',
        action: 'RECYCLE_BIN_RESTORE_CATALOGUE',
        entityType: 'recycle_bin',
        entityId: restored.id,
        details: `Restored catalogue "${restored.auctionTitle}" from Recycle Bin.`,
      });
      res.json({ ok: true, item: restored });
      return;
    }

    if (type === 'auction') {
      const restored = await store.restoreAuction(id);
      if (!restored) {
        res.status(404).json({ message: 'Deleted auction lot not found.' });
        return;
      }
      await store.logActivity({
        actorId: req.authUser?.sub || 'admin',
        actorName: req.authUser?.email || 'Admin',
        actorRole: req.authUser?.role || 'admin',
        action: 'RECYCLE_BIN_RESTORE_AUCTION',
        entityType: 'recycle_bin',
        entityId: restored.auctionCode,
        details: `Restored auction lot "${restored.title}" (${restored.auctionCode}) from Recycle Bin.`,
      });
      res.json({ ok: true, item: restored });
      return;
    }

    const restored = await store.restoreListing(id);
    if (!restored) {
      res.status(404).json({ message: 'Deleted listing not found.' });
      return;
    }
    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'RECYCLE_BIN_RESTORE_LISTING',
      entityType: 'recycle_bin',
      entityId: restored.listingCode,
      details: `Restored listing "${restored.title}" (${restored.listingCode}) from Recycle Bin.`,
    });
    res.json({ ok: true, item: restored });
  }
);

adminRouter.delete(
  '/admin/recycle-bin/:type/:id',
  requireAuth,
  (specialistAdminEnabled ? requirePermission('manage_catalogues', 'manage_auctions', 'moderate_listings') : requirePermission('moderate_listings')),
  async (req: AuthenticatedRequest, res) => {
    const type = String(req.params.type || '').trim();
    if (!specialistAdminEnabled && ['catalogue', 'auction'].includes(type)) {
      res.status(404).json({ message: 'This administration module is inactive.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id || !['catalogue', 'auction', 'listing'].includes(type)) {
      res.status(400).json({ message: 'Invalid recycle bin item type or id.' });
      return;
    }

    if (type === 'catalogue') {
      const existing = await store.findCatalogueById(id);
      if (!existing) {
        res.status(404).json({ message: 'Catalogue not found.' });
        return;
      }
      if (existing.storedFileName) {
        const filePath = path.resolve(CATALOGUES_DIR, existing.storedFileName);
        if (filePath.startsWith(CATALOGUES_DIR + path.sep) && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      await store.deleteCatalogue(id);
      await store.logActivity({
        actorId: req.authUser?.sub || 'admin',
        actorName: req.authUser?.email || 'Admin',
        actorRole: req.authUser?.role || 'admin',
        action: 'RECYCLE_BIN_PURGE_CATALOGUE',
        entityType: 'recycle_bin',
        entityId: id,
        details: `Permanently purged catalogue "${existing.auctionTitle || existing.originalFileName}".`,
      });
      res.json({ ok: true });
      return;
    }

    if (type === 'auction') {
      const ok = await store.deleteAuction(id);
      if (!ok) {
        res.status(404).json({ message: 'Auction lot not found.' });
        return;
      }
      await store.logActivity({
        actorId: req.authUser?.sub || 'admin',
        actorName: req.authUser?.email || 'Admin',
        actorRole: req.authUser?.role || 'admin',
        action: 'RECYCLE_BIN_PURGE_AUCTION',
        entityType: 'recycle_bin',
        entityId: id,
        details: `Permanently purged auction lot ${id} from Recycle Bin.`,
      });
      res.json({ ok: true });
      return;
    }

    const ok = await store.deleteListing(id);
    if (!ok) {
      res.status(404).json({ message: 'Listing not found.' });
      return;
    }
    await store.logActivity({
      actorId: req.authUser?.sub || 'admin',
      actorName: req.authUser?.email || 'Admin',
      actorRole: req.authUser?.role || 'admin',
      action: 'RECYCLE_BIN_PURGE_LISTING',
      entityType: 'recycle_bin',
      entityId: id,
      details: `Permanently purged listing ${id} from Recycle Bin.`,
    });
    res.json({ ok: true });
  }
);

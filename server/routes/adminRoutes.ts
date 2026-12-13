import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  ALL_STAFF_PERMISSIONS,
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
    if (id === req.authUser?.sub) {
      res.status(400).json({ message: 'You cannot change your own account status.' });
      return;
    }
    const status = String(req.body?.status || '') as AccountStatus;
    if (!['verified', 'pending', 'suspended'].includes(status)) {
      res.status(400).json({ message: 'Invalid user status.' });
      return;
    }
    const targetUser = await store.findUserById(id);
    if (!targetUser) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    if (targetUser.role === 'admin' && req.authUser?.role !== 'admin') {
      res.status(403).json({ message: 'Only Super Admin can change Super Admin account status.' });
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
      details: `Changed ${updated.companyName} status to ${status}.`,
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

adminRouter.get(
  '/admin/overview',
  requireAuth,
  requireStaff,
  async (_req, res) => {
    const [
      users,
      listings,
      inquiries,
      businessInquiries,
      catalogues,
      auctions,
      emdRecords,
      settings,
      auctionLeads,
      verifications,
      logistics,
      planRequests,
      quotations,
      revenue,
    ] = await Promise.all([
      store.listUsers(),
      store.listListings(),
      store.listInquiries(),
      store.listBusinessInquiries(),
      store.listCatalogues(),
      store.listAuctions(),
      store.listEmdRecords(),
      store.getSettings(),
      store.listAuctionLeads(),
      store.listVerificationRequests(),
      store.listLogisticsRequests(),
      store.listPlanRequests(),
      store.listQuotations(),
      store.computeRevenueSummary(),
    ]);

    const categoryMap = new Map<string, number>();
    for (const l of listings) {
      categoryMap.set(l.categoryName, (categoryMap.get(l.categoryName) || 0) + 1);
    }

    const recentRegistrations = [...users]
      .sort((a, b) => Date.parse(b.joinedDate) - Date.parse(a.joinedDate))
      .slice(0, 6)
      .map(sanitizeUser);

    res.json({
      stats: {
        totalUsers: users.length,
        buyersCount: users.filter((u) => u.role === 'buyer' || u.role === 'both').length,
        buyersOnlyCount: users.filter((u) => u.role === 'buyer').length,
        sellersCount: users.filter((u) => u.role === 'seller' || u.role === 'both').length,
        sellersOnlyCount: users.filter((u) => u.role === 'seller').length,
        bothCount: users.filter((u) => u.role === 'both').length,
        verifiedBusinesses: users.filter(
          (u) => u.status === 'verified' || u.verificationStatus === 'approved'
        ).length,
        activeListings: listings.filter(
          (l) => !l.isDeleted && l.status === 'active' && (l.moderationStatus || 'approved') === 'approved'
        ).length,
        pendingListingApprovals: listings.filter(
          (l) => !l.isDeleted && l.moderationStatus === 'pending'
        ).length,
        totalListings: listings.filter((l) => !l.isDeleted).length,
        totalInquiries: inquiries.length + businessInquiries.length,
        productInquiriesCount: inquiries.length,
        businessInquiriesCount: businessInquiries.length,
        cataloguesTotal: catalogues.length,
        pendingCatalogueApprovals: catalogues.filter(
          (c) => !c.isDeleted && c.status === 'draft_review'
        ).length,
        auctionSubmissionsPending: listings.filter(
          (l) =>
            l.auctionSubmissionStatus &&
            ['submitted', 'under_review', 'approved'].includes(l.auctionSubmissionStatus)
        ).length,
        totalQuotations: quotations.length,
        upcomingAuctions: auctions.filter((a) => a.status === 'upcoming').length,
        liveAuctions: auctions.filter((a) => a.status === 'live').length,
        completedAuctions: auctions.filter((a) => a.status === 'completed').length,
        pendingApprovalAuctions: auctions.filter((a) => a.status === 'pending_approval').length,
        emdPendingCount: emdRecords.filter((e) => e.status === 'Pending').length,
        emdVerifiedCount: emdRecords.filter((e) => e.status === 'Verified').length,
        emdRefundedCount: emdRecords.filter((e) => e.status === 'Refunded').length,
        emdTotalVerifiedINR: emdRecords
          .filter((e) => e.status === 'Verified' || e.status === 'Adjusted')
          .reduce((sum, e) => sum + e.amount, 0),
        verifiedRevenueINR: revenue.summary.totalRevenue,
        pendingSettlementINR: revenue.summary.pendingSettlementINR,
        auctionLeadsTotal: auctionLeads.length,
        auctionLeadsNew: auctionLeads.filter((l) => l.status === 'New').length,
        pendingVerifications: verifications.filter((v) => v.status === 'pending').length,
        logisticsPending: logistics.filter(
          (r) => r.status === 'New' || r.status === 'Assigned'
        ).length,
        premiumMembers: planRequests.filter((p) => p.status === 'active').length,
      },
      recentRegistrations,
      categoryDistribution: Array.from(categoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      })),
      settings,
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
  requirePermission('manage_catalogues', 'manage_auctions', 'moderate_listings'),
  async (_req, res) => {
    const [allCatalogues, allAuctions, allListings] = await Promise.all([
      store.listCatalogues({ includeDeleted: true }),
      store.listAuctions({ includeDeleted: true }),
      store.listListings({ includeDeleted: true }),
    ]);

    res.json({
      catalogues: allCatalogues.filter((c) => Boolean(c.isDeleted)),
      auctions: allAuctions.filter((a) => Boolean(a.isDeleted)),
      listings: allListings.filter((l) => Boolean(l.isDeleted)),
    });
  }
);

adminRouter.post(
  '/admin/recycle-bin/restore',
  requireAuth,
  requirePermission('manage_catalogues', 'manage_auctions', 'moderate_listings'),
  async (req: AuthenticatedRequest, res) => {
    const type = String(req.body?.type || '').trim();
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
  requirePermission('manage_catalogues', 'manage_auctions', 'moderate_listings'),
  async (req: AuthenticatedRequest, res) => {
    const type = String(req.params.type || '').trim();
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

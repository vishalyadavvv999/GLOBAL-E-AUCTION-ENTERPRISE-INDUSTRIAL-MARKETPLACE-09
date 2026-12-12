import express from 'express';
import { store, sanitizeUser } from '../db/store.ts';
import { requireAuth, requirePermission, ROLE_DEFAULT_PERMISSIONS, type AuthenticatedRequest } from '../middleware/auth.ts';
import type { ActivityLog, StaffPermission, User } from '../../src/types/index.ts';

export const managementRouter = express.Router();
const customerRoles = ['buyer', 'seller', 'both'];
const profileFields = {
  name: 100, companyName: 140, phone: 30, city: 100, state: 100,
  businessType: 100, yearEstablished: 4, aboutCompany: 1200, gstin: 20, pan: 10,
} as const;

managementRouter.use('/admin/management', requireAuth, (_req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store');
  next();
});

managementRouter.get('/admin/management/accounts/:id', requirePermission('manage_users'), async (req: AuthenticatedRequest, res) => {
  const user = await store.findUserById(req.params.id as string);
  if (!user || !customerRoles.includes(user.role)) {
    res.status(404).json({ message: 'Marketplace account not found.' });
    return;
  }
  const staff = await store.findUserById(req.authUser!.sub);
  const permissions = staff?.permissions?.length ? staff.permissions : staff ? ROLE_DEFAULT_PERMISSIONS[staff.role] : [];
  const canSeeEnquiries = staff?.role === 'admin' || permissions.includes('manage_enquiries');
  const [listings, enquiries] = await Promise.all([
    store.listListings(),
    canSeeEnquiries ? store.listInquiries() : Promise.resolve(null),
  ]);
  res.json({
    account: sanitizeUser(user),
    listings: listings.filter((item) => item.sellerId === user.id).map(({ id, title, listingCode, status }) => ({ id, title, listingCode, status })),
    enquiries: enquiries?.filter((item) => item.sellerId === user.id || item.buyerId === user.id)
      .map(({ id, listingTitle, status, createdAt }) => ({ id, listingTitle, status, createdAt })) ?? null,
  });
});

managementRouter.patch('/admin/management/accounts/:id', requirePermission('manage_users'), async (req: AuthenticatedRequest, res) => {
  const user = await store.findUserById(req.params.id as string);
  if (!user || !customerRoles.includes(user.role)) {
    res.status(404).json({ message: 'Marketplace account not found.' });
    return;
  }
  const updates: Partial<User> = {};
  for (const field of Object.keys(profileFields) as (keyof typeof profileFields)[]) {
    const value = req.body?.[field];
    if (value === undefined) continue;
    if (typeof value !== 'string' || value.trim().length > profileFields[field]) {
      res.status(400).json({ message: `Invalid ${field}.` });
      return;
    }
    const trimmed = value.trim();
    if ((field === 'name' || field === 'companyName') && !trimmed) {
      res.status(400).json({ message: 'Name and company are required.' });
      return;
    }
    if (trimmed !== (user[field] ?? '')) updates[field] = trimmed;
  }
  if ((updates.gstin !== undefined || updates.pan !== undefined) &&
      (user.status === 'verified' || user.verificationStatus === 'approved' || user.verificationStatus === 'pending')) {
    res.status(409).json({ message: 'Tax identifiers on verified or pending accounts must be handled through KYC.' });
    return;
  }
  if ((updates.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(updates.pan)) ||
      (updates.gstin && !/^[A-Z0-9]{10,20}$/i.test(updates.gstin)) ||
      (updates.yearEstablished && !/^\d{4}$/.test(updates.yearEstablished))) {
    res.status(400).json({ message: 'Check the PAN, registration ID, or establishment year.' });
    return;
  }
  if (Object.keys(updates).length > 0) {
    const updated = await store.updateUser(user.id, updates);
    if (!updated) {
      res.status(404).json({ message: 'Marketplace account not found.' });
      return;
    }
    await store.logActivity({
      actorId: req.authUser!.sub, actorName: req.authUser!.email, actorRole: req.authUser!.role,
      action: 'MARKETPLACE_PROFILE_UPDATED', entityType: 'user', entityId: user.id,
      details: `Updated profile fields: ${Object.keys(updates).join(', ')}.`,
    });
    res.json({ account: sanitizeUser(updated) });
    return;
  }
  res.json({ account: sanitizeUser(user) });
});

managementRouter.get('/admin/management/categories', requirePermission('manage_content', 'manage_catalogues'), async (_req, res) => {
  const categories = await store.listCategories();
  const records = await Promise.all(categories.map(async (category) => {
    const logs = await store.listActivityLogs(100, { entityType: 'category', entityId: category.slug });
    const createdAt = logs.find((log) => log.action === 'CATEGORY_CREATED')?.createdAt;
    return { category, createdAt };
  }));
  res.json({ records });
});

managementRouter.get('/admin/management/products', requirePermission('moderate_listings'), async (_req, res) => {
  res.json({ listings: await store.listListings() });
});

const auditScopes: Record<string, { entityType: ActivityLog['entityType']; permissions: StaffPermission[] }> = {
  accounts: { entityType: 'user', permissions: ['manage_users'] },
  kyc: { entityType: 'user', permissions: ['manage_users', 'manage_accounts'] },
  products: { entityType: 'listing', permissions: ['moderate_listings'] },
  categories: { entityType: 'category', permissions: ['manage_content', 'manage_catalogues'] },
  catalogues: { entityType: 'catalogue', permissions: ['manage_catalogues', 'manage_auctions'] },
};

for (const [module, { entityType, permissions }] of Object.entries(auditScopes)) {
  managementRouter.get(`/admin/management/${module}/:id/activity`, requirePermission(...permissions), async (req, res) => {
    const logs = await store.listActivityLogs(100, { entityType, entityId: req.params.id });
    res.json({ logs: module === 'kyc' ? logs.filter((log) => log.action.startsWith('KYC_')) : logs });
  });
}

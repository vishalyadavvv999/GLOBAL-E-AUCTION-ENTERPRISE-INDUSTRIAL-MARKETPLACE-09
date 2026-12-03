import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import { sanitizeUser, store } from '../db/store';
import type { AccountStatus } from '../../src/types';

export const adminRouter = express.Router();

adminRouter.get('/settings', async (_req, res) => {
  const settings = await store.getSettings();
  res.json({ settings });
});

adminRouter.put(
  '/admin/settings',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const settings = await store.updateSettings(req.body || {});
    res.json({ settings });
  }
);

adminRouter.get(
  '/admin/users',
  requireAuth,
  requireRole('admin'),
  async (_req, res) => {
    const users = await store.listUsers();
    res.json({ users: users.map(sanitizeUser) });
  }
);

adminRouter.patch(
  '/admin/users/:id/status',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const id = String(req.params.id || '').trim();
    const status = String(req.body?.status || '') as AccountStatus;
    if (!['verified', 'pending', 'suspended'].includes(status)) {
      res.status(400).json({ message: 'Invalid user status.' });
      return;
    }
    const updated = await store.updateUser(id, { status });
    if (!updated) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  }
);

adminRouter.get(
  '/admin/overview',
  requireAuth,
  requireRole('admin'),
  async (_req, res) => {
    const [users, listings, inquiries, auctions, settings] = await Promise.all([
      store.listUsers(),
      store.listListings(),
      store.listInquiries(),
      store.listAuctions(),
      store.getSettings(),
    ]);

    res.json({
      stats: {
        totalUsers: users.length,
        buyersCount: users.filter((u) => u.role === 'buyer').length,
        sellersCount: users.filter((u) => u.role === 'seller').length,
        activeListings: listings.filter((l) => l.status === 'active').length,
        totalListings: listings.length,
        totalInquiries: inquiries.length,
        upcomingAuctions: auctions.filter((a) => a.status === 'upcoming').length,
        liveAuctions: auctions.filter((a) => a.status === 'live').length,
        completedAuctions: auctions.filter((a) => a.status === 'completed').length,
      },
      settings,
    });
  }
);

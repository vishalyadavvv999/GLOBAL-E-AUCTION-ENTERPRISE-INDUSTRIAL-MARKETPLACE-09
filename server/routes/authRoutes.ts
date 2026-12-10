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
import type { SellerPublicProfile, UserRole } from '../../src/types/index.ts';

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
      allowedUpdates[field] = req.body[field].trim();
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

  res.json({ user: sanitizeUser(updated) });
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

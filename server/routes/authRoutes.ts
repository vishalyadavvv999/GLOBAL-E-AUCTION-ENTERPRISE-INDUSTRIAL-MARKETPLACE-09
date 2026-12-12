import { randomUUID } from 'node:crypto';
import express, { type RequestHandler } from 'express';
import { ENV } from '../config/env.ts';
import {
  type AuthenticatedRequest,
  clearSessionCookie,
  hashPassword,
  isStaffRole,
  isRetiredDemoPassword,
  optionalAuth,
  getActiveSessionUser,
  hasStaffPermission,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../middleware/auth.ts';
import { sanitizeUser, store } from '../db/store.ts';
import type { SellerPublicProfile, UserRole } from '../../src/types/index.ts';

export const authRouter = express.Router();

const authWindowMs = 15 * 60 * 1000;

function limitAuthRequests(maxAttempts: number): RequestHandler {
  const attempts = new Map<string, { count: number; expiresAt: number }>();
  let nextCleanup = 0;
  return (req, res, next) => {
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [key, entry] of attempts) if (entry.expiresAt <= now) attempts.delete(key);
      nextCleanup = now + 60_000;
    }
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const old = attempts.get(key);
    const entry = old && old.expiresAt > now ? old : { count: 0, expiresAt: now + authWindowMs };
    if (entry.count >= maxAttempts || (!old && attempts.size >= 10_000)) {
      res.set('Retry-After', String(Math.ceil((entry.expiresAt - now) / 1000)));
      res.status(429).json({ message: 'Too many attempts. Please try again later.' });
      return;
    }
    entry.count += 1;
    attempts.set(key, entry);
    next();
  };
}

authRouter.post('/auth/register', limitAuthRequests(15), async (req, res) => {
  try {
    const fields = ['name', 'email', 'phone', 'companyName', 'gstin', 'pan', 'city', 'state', 'password', 'role', 'businessType'];
    if (fields.some((field) => req.body?.[field] !== undefined && typeof req.body[field] !== 'string')) {
      res.status(400).json({ message: 'Enter registration details as text.' });
      return;
    }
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
    const phoneDigits = phone.replace(/\D/g, '');
    if (!/^[+\d ().-]+$/.test(phone) || phoneDigits.length < 10 || phoneDigits.length > 15 ||
        [name, companyName, city, state, businessType].some((value) => value.length > 160) || email.length > 254 ||
        gstin.length > 15 || pan.length > 10) {
      res.status(400).json({ message: 'Check your phone number and the length of your business details.' });
      return;
    }
    if (password.length < 6 || password.length > 128 || isRetiredDemoPassword(password)) {
      res.status(400).json({ message: 'Choose a password between 6 and 128 characters that is not a retired demonstration password.' });
      return;
    }

    const existing = await store.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ message: 'An account with this email address already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const created = await store.createUser({
      id: `${role}-${randomUUID()}`,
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
    if ((err as { code?: number }).code === 11000) {
      res.status(409).json({ message: 'An account with this email address already exists.' });
      return;
    }
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
});

authRouter.post('/auth/login', limitAuthRequests(30), async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const user = await store.findUserByEmail(email);
    if (!user || password.length > 128 || isRetiredDemoPassword(password) || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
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
  const requestedRole = String(req.body?.role || 'buyer') as UserRole;
  const users = await store.listUsers();
  const matched =
    users.find((u) => u.role === requestedRole && u.status === 'verified') ||
    users.find((u) => u.role === requestedRole && u.status !== 'suspended');

  if (!matched) {
    res.status(404).json({ message: 'Demo profile not available.' });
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

authRouter.post('/auth/change-password', requireAuth, limitAuthRequests(15), async (req: AuthenticatedRequest, res) => {
  const user = req.sessionUser;
  const { currentPassword, newPassword } = req.body ?? {};
  if (!user) {
    res.status(401).json({ message: 'Please sign in first.' });
    return;
  }
  if (typeof currentPassword !== 'string' || currentPassword.length > 128 ||
      !verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
    res.status(400).json({ message: 'Your current password is incorrect.' });
    return;
  }
  if (typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 128 ||
      newPassword === currentPassword || isRetiredDemoPassword(newPassword)) {
    res.status(400).json({ message: 'Choose a different password between 12 and 128 characters.' });
    return;
  }
  const { hash, salt } = hashPassword(newPassword);
  const changed = await store.changeUserPassword(user.id, user.passwordHash, hash, salt);
  if (!changed) {
    res.status(409).json({ message: 'Your account changed. Sign in again and retry.' });
    return;
  }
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

  // Allow non-staff users to switch their workspace mode between buyer / seller / both
  if (
    !isStaffRole(currentAccount.role) &&
    typeof req.body?.role === 'string' &&
    ['buyer', 'seller', 'both'].includes(req.body.role)
  ) {
    allowedUpdates.role = req.body.role;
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

  const viewer = await getActiveSessionUser(req);
  res.set('Cache-Control', 'private, no-store');
  const isOwnerOrAdmin =
    hasStaffPermission(viewer, 'moderate_listings') || viewer?.id === sellerId;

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
            gstNumber: undefined,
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
    gstin: isOwnerOrAdmin ? user.gstin : '',
    status: user.status,
    verificationStatus:
      user.verificationStatus || (user.status === 'verified' ? 'approved' : 'unverified'),
    isFeaturedProfile: Boolean(user.isFeaturedProfile),
    subscriptionPlanName: user.subscriptionPlanName || 'Free Seller Account',
    joinedDate: user.joinedDate,
    businessType: user.businessType || '',
    yearEstablished: user.yearEstablished || '',
    aboutCompany: user.aboutCompany || '',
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
      yearEstablished: user.yearEstablished || '',
      aboutCompany: user.aboutCompany || '',
      categoriesHandled: user.categoriesHandled || [],
      activeListingsCount: activeCount,
    };
  });

  res.json({ sellers });
});

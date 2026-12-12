import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { ENV } from '../config/env.ts';
import { store } from '../db/store.ts';
import type { StaffPermission, StaffRole, User, UserRole } from '../../src/types/index.ts';

export const SESSION_COOKIE_NAME = 'gea_session';

export const STAFF_ROLES: StaffRole[] = [
  'admin',
  'catalogue_manager',
  'auction_manager',
  'accounts_manager',
  'support_staff',
];

export const ALL_STAFF_PERMISSIONS: StaffPermission[] = [
  'manage_auctions',
  'manage_catalogues',
  'verify_emd',
  'manage_accounts',
  'moderate_listings',
  'manage_enquiries',
  'manage_users',
  'manage_content',
  'view_reports',
];

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, StaffPermission[]> = {
  buyer: [],
  seller: [],
  both: [],
  admin: [...ALL_STAFF_PERMISSIONS],
  catalogue_manager: ['manage_catalogues', 'manage_content', 'view_reports'],
  auction_manager: ['manage_auctions', 'manage_catalogues', 'moderate_listings', 'view_reports'],
  accounts_manager: ['verify_emd', 'manage_accounts', 'view_reports'],
  support_staff: ['manage_enquiries', 'moderate_listings', 'manage_users', 'view_reports'],
};

export function isStaffRole(role?: UserRole | string): boolean {
  return Boolean(role && (STAFF_ROLES as string[]).includes(role));
}

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
  permissions?: string[];
  exp: number;
  passwordVersion: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthTokenPayload;
  sessionUser?: Awaited<ReturnType<typeof store.findUserById>>;
}

// The legacy demonstration password is retired for both existing and new accounts.
export function isRetiredDemoPassword(password: string): boolean {
  return crypto.createHash('sha256').update(password).digest('hex') ===
    'bc95fa5a35a6277205318fc6b5eb1ee3a46ea76f86bc67f8f6b87fea66dfea5f';
}

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  if (!hash || !salt) return false;
  const computed = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): Buffer {
  const pad = 4 - (input.length % 4 || 4);
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad === 4 ? 0 : pad);
  return Buffer.from(normalized, 'base64');
}

export function signSessionToken(
  user: Pick<User, 'id' | 'role' | 'email' | 'permissions'> & { passwordHash: string },
  ttlHours = 12
): {
  token: string;
  expiresAt: string;
} {
  const expMs = Date.now() + ttlHours * 3600 * 1000;
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: AuthTokenPayload = {
    sub: user.id,
    role: user.role,
    email: user.email,
    permissions:
      Array.isArray(user.permissions) && user.permissions.length > 0
        ? user.permissions
        : ROLE_DEFAULT_PERMISSIONS[user.role] || [],
    exp: Math.floor(expMs / 1000),
    passwordVersion: sessionPasswordVersion(user.passwordHash),
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', ENV.jwtSecret).update(`${header}.${body}`).digest()
  );
  return {
    token: `${header}.${body}.${signature}`,
    expiresAt: new Date(expMs).toISOString(),
  };
}

export function verifySessionToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', ENV.jwtSecret).update(`${header}.${body}`).digest()
    );
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(body).toString('utf8')) as AuthTokenPayload;
    if (!payload.sub || !payload.role || typeof payload.exp !== 'number') return null;
    if (payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const cookieHeader = req.headers.cookie;
  if (typeof cookieHeader === 'string' && cookieHeader.length > 0) {
    const parts = cookieHeader.split(';');
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const key = part.slice(0, idx).trim();
      if (key === SESSION_COOKIE_NAME) {
        return decodeURIComponent(part.slice(idx + 1).trim());
      }
    }
  }
  return null;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https' || ENV.isProd;
  const maxAge = 12 * 3600;
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https' || ENV.isProd;
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function sessionPasswordVersion(passwordHash: string): string {
  return crypto.createHmac('sha256', ENV.jwtSecret).update('session-password:' + passwordHash).digest('hex');
}

function loadSession(req: AuthenticatedRequest, token: string) {
  const payload = verifySessionToken(token);
  if (!payload) return Promise.resolve(false);
  return store.findUserById(payload.sub).then((user) => {
    if (!user || user.status === 'suspended' || payload.passwordVersion !== sessionPasswordVersion(user.passwordHash)) return false;
    req.sessionUser = user;
    req.authUser = { ...payload, role: user.role, email: user.email, permissions: user.permissions };
    return true;
  });
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractTokenFromRequest(req);
  if (!token) {
    res.status(401).json({ message: 'Authentication required. Please sign in.' });
    return;
  }
  void loadSession(req, token).then((active) => {
    if (active) next();
    else res.status(401).json({ message: 'Session expired or invalid. Please sign in again.' });
  }).catch(next);
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractTokenFromRequest(req);
  if (!token) { next(); return; }
  void loadSession(req, token).then(() => next()).catch(next);
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ message: 'Insufficient role permissions for this operation.' });
      return;
    }
    next();
  };
}

export function requireStaff(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  if (!isStaffRole(req.authUser.role)) {
    res.status(403).json({ message: 'Authorized enterprise staff access required.' });
    return;
  }
  next();
}

export function hasStaffPermission(user: User | null, ...required: StaffPermission[]) {
  if (!user || user.status === 'suspended' || !isStaffRole(user.role)) return false;
  const permissions = user.permissions?.length ? user.permissions : ROLE_DEFAULT_PERMISSIONS[user.role] || [];
  return user.role === 'admin' || required.some((permission) => permissions.includes(permission));
}

export async function getActiveSessionUser(req: AuthenticatedRequest) {
  const user = req.authUser && (req.sessionUser ?? await store.findUserById(req.authUser.sub));
  return user && user.status !== 'suspended' ? user : null;
}

export function requirePermission(...requiredPermissions: StaffPermission[]) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    if (!req.authUser) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    const dbUser = await getActiveSessionUser(req);
    if (!dbUser || dbUser.status === 'suspended' || !isStaffRole(dbUser.role)) {
      res.status(403).json({ message: 'Staff account permission denied.' });
      return;
    }
    const allowed = hasStaffPermission(dbUser, ...requiredPermissions);
    if (!allowed) {
      res.status(403).json({
        message: 'You do not have departmental permission for this operation.',
      });
      return;
    }
    next();
  };
}

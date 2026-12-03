import crypto from 'crypto';

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const ENV = {
  port: Number(process.env.PORT) || 3000,
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || ephemeralJwtSecret,
  freeMarketplaceLaunch: process.env.FREE_MARKETPLACE_LAUNCH !== 'false',
  allowDemoAuth: process.env.ALLOW_DEMO_AUTH !== 'false',
};

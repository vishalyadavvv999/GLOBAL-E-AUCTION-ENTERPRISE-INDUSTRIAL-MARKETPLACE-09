import crypto from 'crypto';

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const ENV = {
  port: Number(process.env.PORT) || 3000,
  isProd: process.env.NODE_ENV === 'production',
  managementReview: process.env.MANAGEMENT_REVIEW === 'true',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || ephemeralJwtSecret,
  freeMarketplaceLaunch: process.env.FREE_MARKETPLACE_LAUNCH !== 'false',
  allowDemoAuth: process.env.ALLOW_DEMO_AUTH === 'true',
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
};


export function verifyDeploymentConfig(): void {
  if (process.env.VERIFY_DEPLOYMENT_CONFIG !== 'true') return;
  const invalid: string[] = [];
  if (!ENV.isProd) invalid.push('NODE_ENV');
  if (!ENV.mongodbUri) invalid.push('MONGODB_URI');
  if ((process.env.JWT_SECRET || '').trim().length < 32) invalid.push('JWT_SECRET');
  if (ENV.allowDemoAuth) invalid.push('ALLOW_DEMO_AUTH');
  if (!ENV.freeMarketplaceLaunch) invalid.push('FREE_MARKETPLACE_LAUNCH');
  if (process.env.ENABLE_SPECIALIST_ADMIN_MODULES === 'true') invalid.push('ENABLE_SPECIALIST_ADMIN_MODULES');
  try {
    const origin = new URL(process.env.PUBLIC_SITE_ORIGIN || '');
    if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/') invalid.push('PUBLIC_SITE_ORIGIN');
  } catch { invalid.push('PUBLIC_SITE_ORIGIN'); }
  if (invalid.length) throw new Error(`Invalid deployment configuration: ${invalid.join(', ')}`);
}

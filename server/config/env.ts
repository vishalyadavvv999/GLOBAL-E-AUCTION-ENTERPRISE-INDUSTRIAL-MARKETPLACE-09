import 'dotenv/config';
import crypto from 'crypto';

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const ENV = {
  appHostingTrial: process.env.APP_HOSTING_TRIAL === 'true',
  port: Number(process.env.PORT) || 3000,
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || ephemeralJwtSecret,
  freeMarketplaceLaunch: process.env.FREE_MARKETPLACE_LAUNCH !== 'false',
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
};


if (process.env.K_SERVICE || ENV.appHostingTrial) {
  for (const key of ['FIREBASE_PROJECT_ID', 'FIREBASE_WEB_API_KEY', 'JWT_SECRET']) {
    if (!process.env[key]?.trim()) throw new Error('Missing Cloud Run setting ' + key);
  }
  if (!ENV.appHostingTrial && !ENV.mongodbUri && process.env.MARKETPLACE_PREVIEW !== 'true') {
    throw new Error('A production marketplace needs a persistent MongoDB connection.');
  }
}

import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { ENV } from '../server/config/env.ts';
import { initDatabase, store } from '../server/db/store.ts';
import { hashPassword, isRetiredDemoPassword } from '../server/middleware/auth.ts';

const email = process.env.REVIEW_ADMIN_EMAIL?.trim().toLowerCase() ?? '';
const password = process.env.REVIEW_ADMIN_PASSWORD ?? '';
if (!ENV.managementReview || ENV.allowDemoAuth || !ENV.freeMarketplaceLaunch) {
  throw new Error('Provisioning requires an isolated management-review environment.');
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 16 ||
    password.length > 128 || isRetiredDemoPassword(password)) {
  throw new Error('Set a valid administrator email and a unique password between 16 and 128 characters.');
}
try {
  await initDatabase();
  if (await store.findUserByEmail(email)) throw new Error('That account already exists.');
  const { hash, salt } = hashPassword(password);
  await store.createUser({
    id: 'admin-' + randomUUID(),
    name: 'Management Administrator', email, phone: '0000000000',
    companyName: 'Global E-Auction', city: 'New Delhi', state: 'Delhi',
    gstin: '', pan: '', role: 'admin', status: 'verified', verificationStatus: 'unverified',
    subscriptionPlanId: '', subscriptionPlanName: '', joinedDate: new Date().toISOString().slice(0, 10),
    emdBalance: 0, businessType: 'Marketplace Administration', yearEstablished: '', aboutCompany: '',
    categoriesHandled: [], showPhonePublicly: false, showEmailPublicly: false, allowWhatsappContact: false,
    passwordHash: hash, passwordSalt: salt,
  });
  console.log('Management-review administrator created.');
} finally {
  await mongoose.disconnect();
}

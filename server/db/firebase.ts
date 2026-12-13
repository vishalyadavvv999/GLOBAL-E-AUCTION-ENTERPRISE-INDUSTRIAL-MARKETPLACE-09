import 'dotenv/config';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { StoredUser } from './store.ts';

const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
const apiKey = process.env.FIREBASE_WEB_API_KEY?.trim();
if (!!projectId !== !!apiKey) throw new Error('Set both Firebase project ID and Web API key.');
const app = projectId ? initializeApp({ projectId }) : null;
export const firebaseAuth = app && getAuth(app);
const db = app && getFirestore(app);
db?.settings({ ignoreUndefinedProperties: true });
export const profiles = db?.collection('marketplaceUsers');

export function readProfile(doc: FirebaseFirestore.DocumentSnapshot): StoredUser | null {
  if (!doc.exists) return null;
  return { ...doc.data(), id: doc.id, passwordHash: '', passwordSalt: '' } as StoredUser;
}

async function authenticate(email: string, password: string) {
  if (!firebaseAuth) throw new Error('Firebase is not configured');
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const base = emulator ? 'http://' + emulator + '/' : 'https://';
  const response = await fetch(base + 'identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(apiKey!), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 400) return null;
  if (!response.ok) throw new Error('Firebase authentication unavailable');
  const { idToken } = await response.json();
  return firebaseAuth.verifyIdToken(idToken);
}

// Firebase accounts provisioned outside the app get a profile exactly once.
// Never infer a staff role from an email address or a login form.
export async function loginProfile(email: string, password: string) {
  const identity = await authenticate(email, password);
  if (!identity || !profiles) return null;
  const ref = profiles.doc(identity.uid);
  return ref.firestore.runTransaction(async tx => {
    const existing = readProfile(await tx.get(ref));
    if (existing) return existing;
    const profile = {
      id: identity.uid, email, name: identity.name || 'New user',
      phone: '', companyName: '', city: '', state: '', gstin: '', pan: '',
      role: 'buyer' as const, status: 'pending' as const,
      verificationStatus: 'unverified' as const, emdBalance: 0,
      joinedDate: new Date().toISOString().slice(0, 10),
      subscriptionPlanId: 'plan-free', subscriptionPlanName: 'Free Starter Plan',
    };
    tx.create(ref, profile);
    return { ...profile, passwordHash: '', passwordSalt: '' };
  });
}

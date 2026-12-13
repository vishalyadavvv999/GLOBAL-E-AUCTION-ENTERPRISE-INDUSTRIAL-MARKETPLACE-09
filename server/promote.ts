import { initDatabase, store } from './db/store.ts';
import { ROLE_DEFAULT_PERMISSIONS } from './middleware/auth.ts';
import { ENV } from './config/env.ts';

const id = process.argv[2];
if (!id) throw new Error('Pass the exact registered user ID.');
const mode = await initDatabase();
if (ENV.mongodbUri && mode !== 'mongodb') throw new Error('MongoDB unavailable');
const user = await store.findUserById(id);
if (!user || user.status === 'suspended') throw new Error('No active account for this ID.');
await store.updateUser(id, {
  role: 'admin', status: 'verified', permissions: ROLE_DEFAULT_PERMISSIONS.admin,
});
console.log('Admin access granted to', user.email);
process.exit(0);

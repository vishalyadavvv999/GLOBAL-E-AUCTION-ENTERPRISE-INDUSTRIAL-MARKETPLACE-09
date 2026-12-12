import { writeFileSync } from 'node:fs';

const value = process.argv[2];
if (!value) throw new Error('Pass the authorised backend HTTPS origin.');
const backend = new URL(value);
if (backend.protocol !== 'https:' || backend.href !== backend.origin + '/' || backend.username || backend.password) {
  throw new Error('Use a plain HTTPS origin with no credentials or path.');
}
const routes = ['/api/:path*', '/uploads/:path*', '/robots.txt', '/sitemap.xml'];
const config = {
  framework: 'vite',
  installCommand: 'npm ci --legacy-peer-deps --include=dev',
  buildCommand: 'VITE_READ_ONLY_DEMO=false npm run build',
  outputDirectory: 'dist',
  rewrites: [
    ...routes.map((source) => ({ source, destination: backend.origin + source })),
    { source: '/((?!assets/|home/|fonts/|src/|favicon\\.svg).*)', destination: '/index.html' },
  ],
};
writeFileSync('vercel.json', JSON.stringify(config, null, 2) + '\n', { flag: 'wx' });

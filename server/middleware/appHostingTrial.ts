import crypto from 'node:crypto';
import express from 'express';
import { ENV } from '../config/env.ts';

const gate = express.urlencoded({ extended: false, limit: '1kb' });
const form = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Global E-Auction | Account preview</title>
<body style="font:16px/1.5 system-ui;color:#10243a;background:#f4f6f9;margin:8vh auto;padding:1rem;max-width:28rem">
<h1>Global E-Auction</h1><h2>Account preview</h2>
<p>Test registration, sign-in and user management. Use test details only. Uploads and trading are disabled.</p>
<form method="post" action="/preview-access">
<label>Preview password <input required type="password" name="password" autocomplete="current-password"></label>
<button type="submit">Continue</button></form></body></html>`;

function matches(left: string, right: string) {
  const digest = (value: string) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(left), digest(right));
}

export function installTrial(app: express.Express) {
  const password = process.env.PREVIEW_PASSWORD;
  if (!password || password.length < 16) throw new Error('Set a random preview password of at least 16 characters.');
  const ticket = crypto.createHmac('sha256', ENV.jwtSecret).update('preview:' + password).digest('hex');
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  app.post('/preview-access', gate, (req, res) => {
    if (!matches(String(req.body?.password || ''), password)) {
      res.status(403).send(form.replace('<form', '<p>Incorrect password. Please try again.</p><form'));
      return;
    }
    res.cookie('__Host-auction-preview', ticket, {
      httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 8 * 3600_000,
    });
    res.redirect(303, '/login');
  });
  app.use((req, res, next) => {
    const cookie = req.headers.cookie?.match(/(?:^|;\s*)__Host-auction-preview=([a-f0-9]{64})(?:;|$)/);
    if (!cookie || !matches(cookie[1], ticket)) {
      if (req.path.startsWith('/api/')) res.status(401).json({ message: 'Reload the page to unlock the preview.' });
      else res.status(200).send(form);
      return;
    }
    next();
  });
  app.use('/api', (req, res, next) => {
    const allowed = ['GET', 'HEAD'].includes(req.method) ||
      (req.method === 'POST' && /^\/auth\/(register|login|logout)$/.test(req.path)) ||
      (req.method === 'PUT' && req.path === '/users/profile') ||
      (req.method === 'PATCH' && /^\/admin\/users\/[^/]+\/(status|role)$/.test(req.path));
    if (allowed && req.path !== '/export-zip') return next();
    res.status(403).json({ message: 'This preview supports account testing only. Trading and file changes are disabled.' });
  });
}

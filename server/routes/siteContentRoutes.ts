import express, { type NextFunction, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { requireAuth, requirePermission, type AuthenticatedRequest } from '../middleware/auth.ts';
import { store } from '../db/store.ts';
import { cmsReferences, CmsConflict, effectivePublication, mediaUsage, publicCmsContent, readCms, readCmsPublication, updateCms, type CmsState } from '../db/siteContentStore.ts';
import { cmsDate, cmsText, InvalidCmsContent, validateCms } from '../services/cmsValidation.ts';
import { cmsMediaDirectory, cmsMediaPath, processCmsMedia } from '../services/cmsMedia.ts';
import { defaultSiteContent, legalPages, type CmsMedia, type CmsWorkspace, type PublicContent } from '../../src/cms/siteContent.ts';

export const siteContentRouter = express.Router();
const base = '/admin/site-cms';

function handle(operation: (request: AuthenticatedRequest, response: Response) => Promise<void>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    void operation(req, res).catch((error: unknown) => {
      if (error instanceof InvalidCmsContent || error instanceof CmsConflict) {
        res.status(error instanceof CmsConflict ? 409 : 400).json({ message: error.message });
      } else next(error);
    });
  };
}

function publicView(content: PublicContent['content'], state: CmsState): PublicContent {
  const referenced = new Set(cmsReferences(content).map(([id]) => id));
  return { content, imageAlt: Object.fromEntries(state.media.filter((file) => referenced.has(file.id)).map((file) => [file.id, file.alt])) };
}

function workspace(state: CmsState, canPublish: boolean): CmsWorkspace {
  const current = effectivePublication(state);
  return {
    version: state.version, draft: state.draft, canPublish, media: state.media, usage: mediaUsage(state), audit: state.audit,
    published: current && { id: current.id, actor: current.actor, at: current.at, effectiveAt: current.effectiveAt },
    scheduled: state.scheduled && current !== state.scheduled
      ? { id: state.scheduled.id, actor: state.scheduled.actor, at: state.scheduled.at, effectiveAt: state.scheduled.effectiveAt } : null,
    revisions: state.revisions.map(({ id, actor, at, action }) => ({ id, actor, at, action })),
  };
}

function appendEvent(state: CmsState, actor: string, action: string, revision = false) {
  const event = { id: randomUUID(), actor, action, at: new Date().toISOString() };
  state.audit = [event, ...state.audit].slice(0, 150);
  if (revision) state.revisions = [{ ...event, content: structuredClone(state.draft) }, ...state.revisions].slice(0, 30);
}

async function adminPublisher(req: AuthenticatedRequest) {
  const actor = await store.findUserById(req.authUser!.sub);
  return actor?.role === 'admin' && actor.status !== 'suspended';
}

siteContentRouter.get('/site-content', handle(async (_req, res) => {
  const state = await readCmsPublication();
  const publication = effectivePublication(state);
  const content = publicCmsContent(publication?.content || defaultSiteContent);
  const references = new Set(cmsReferences(content).map(([id]) => id));
  const imageAlt = Object.fromEntries(Object.entries(publication?.imageAlt || {}).filter(([id]) => references.has(id)));
  res.set('Cache-Control', 'no-store').json({ content, imageAlt });
}));

siteContentRouter.use(base, requireAuth, requirePermission('manage_content'), (_req, res, next) => {
  res.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  next();
});

siteContentRouter.get(base, handle(async (req, res) => {
  res.json(workspace(await readCms(), await adminPublisher(req)));
}));

siteContentRouter.get(`${base}/preview`, handle(async (_req, res) => {
  const state = await readCms();
  res.json(publicView(state.draft, state));
}));

siteContentRouter.put(`${base}/draft`, handle(async (req, res) => {
  const state = await updateCms(req.body?.version, (current) => {
    current.draft = validateCms(req.body?.content, current.media);
    appendEvent(current, req.authUser!.email, 'Draft saved', true);
  });
  res.json(workspace(state, await adminPublisher(req)));
}));

siteContentRouter.post(`${base}/restore/:id`, handle(async (req, res) => {
  const state = await updateCms(req.body?.version, (current) => {
    const revision = current.revisions.find((item) => item.id === req.params.id);
    if (!revision) throw new InvalidCmsContent('Revision is no longer available.');
    current.draft = validateCms(revision.content, current.media);
    appendEvent(current, req.authUser!.email, `Revision ${revision.id.slice(0, 8)} restored as draft`, true);
  });
  res.json(workspace(state, await adminPublisher(req)));
}));

siteContentRouter.post(`${base}/publish`, handle(async (req, res) => {
  if (!await adminPublisher(req)) {
    res.status(403).json({ message: 'Administrator approval is required to publish.' });
    return;
  }
  const effectiveAt = cmsDate(req.body?.effectiveAt);
  if (effectiveAt && Date.parse(effectiveAt) <= Date.now()) throw new InvalidCmsContent('Choose a publication time in the future.');
  const state = await updateCms(req.body?.version, (current) => {
    const content = validateCms(current.draft, current.media, true);
    const previous = current.published?.content || defaultSiteContent;
    const legalChanged = legalPages.some((key) =>
      ['title', 'body', 'document'].some((field) => content.pages[key][field as 'title' | 'body' | 'document'] !== previous.pages[key][field as 'title' | 'body' | 'document'])
    );
    if (legalChanged && req.body?.approveLegal !== true) throw new InvalidCmsContent('A management administrator must explicitly approve changes to legal content.');
    const at = new Date().toISOString();
    const publication = { id: randomUUID(), content, imageAlt: publicView(content, current).imageAlt, effectiveAt: effectiveAt || at, at, actor: req.authUser!.email };
    if (effectiveAt) current.scheduled = publication;
    else {
      current.published = publication;
      current.scheduled = null;
    }
    appendEvent(current, req.authUser!.email, `${effectiveAt ? 'Publication scheduled' : 'Website published'}${legalChanged ? ' with legal approval' : ''}`, true);
  });
  res.json(workspace(state, true));
}));

siteContentRouter.post(`${base}/cancel-schedule`, handle(async (req, res) => {
  if (!await adminPublisher(req)) {
    res.status(403).json({ message: 'Administrator approval is required.' });
    return;
  }
  const state = await updateCms(req.body?.version, (current) => {
    if (!current.scheduled) throw new InvalidCmsContent('No future publication is scheduled.');
    current.scheduled = null;
    appendEvent(current, req.authUser!.email, 'Scheduled publication cancelled');
  });
  res.json(workspace(state, true));
}));

siteContentRouter.post(`${base}/media`, handle(async (req, res) => {
  if ((await readCms()).version !== req.body?.version) throw new CmsConflict();
  const { buffer, ...metadata } = await processCmsMedia(req.body?.dataUrl);
  const name = cmsText(req.body?.name, 120).replace(/[\\/\r\n]/g, '-');
  if (!name) throw new InvalidCmsContent('Enter a file name.');
  const file: CmsMedia = {
    id: randomUUID(), name, alt: cmsText(req.body?.alt, 180), bytes: buffer.length, ...metadata,
    uploadedAt: new Date().toISOString(),
  };
  const filename = cmsMediaPath(file.id);
  await fs.mkdir(cmsMediaDirectory, { recursive: true, mode: 0o700 });
  await fs.writeFile(filename, buffer, { mode: 0o600, flag: 'wx' });
  let state: CmsState;
  try {
    state = await updateCms(req.body?.version, (current) => {
      if (current.media.length >= 400) throw new InvalidCmsContent('The media library is full. Remove unused files before uploading.');
      current.media = [file, ...current.media];
      appendEvent(current, req.authUser!.email, `Uploaded ${name}`);
    });
  } catch (error) {
    await fs.unlink(filename).catch(() => undefined);
    throw error;
  }
  res.status(201).json(workspace(state, await adminPublisher(req)));
}));

siteContentRouter.patch(`${base}/media/:id`, handle(async (req, res) => {
  const state = await updateCms(req.body?.version, (current) => {
    const file = current.media.find((item) => item.id === req.params.id);
    if (!file || file.mime === 'application/pdf') throw new InvalidCmsContent('Choose an image to update its alternative text.');
    file.alt = cmsText(req.body?.alt, 180);
    appendEvent(current, req.authUser!.email, `Updated alternative text for ${file.name}`);
  });
  res.json(workspace(state, await adminPublisher(req)));
}));

siteContentRouter.delete(`${base}/media/:id`, handle(async (req, res) => {
  const id = String(req.params.id);
  const state = await updateCms(req.body?.version, (current) => {
    const file = current.media.find((item) => item.id === id);
    if (!file) throw new InvalidCmsContent('Media was not found.');
    if (mediaUsage(current)[id]?.length) throw new InvalidCmsContent('This file is used by website content or retained revisions.');
    current.media = current.media.filter((item) => item.id !== id);
    appendEvent(current, req.authUser!.email, `Removed ${file.name}`);
  });
  await fs.unlink(cmsMediaPath(id)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') console.error('Could not remove an unreferenced CMS file:', error.code);
  });
  res.json(workspace(state, await adminPublisher(req)));
}));

function serveMedia(file: CmsMedia | undefined, res: Response) {
  if (!file) { res.sendStatus(404); return; }
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': file.mime };
  if (file.mime === 'application/pdf') {
    res.set('Content-Security-Policy', 'sandbox');
    res.attachment(file.name.toLowerCase().endsWith('.pdf') ? file.name : `${file.name}.pdf`);
  }
  res.sendFile(cmsMediaPath(file.id), { headers }, (error) => {
    if (error && !res.headersSent) res.sendStatus(404);
  });
}

siteContentRouter.get(`${base}/media/:id`, handle(async (req, res) => {
  serveMedia((await readCms()).media.find((item) => item.id === req.params.id), res);
}));

siteContentRouter.get('/site-media/:id', handle(async (req, res) => {
  const state = await readCmsPublication();
  const publication = effectivePublication(state);
  const id = req.params.id;
  if (!publication || !cmsReferences(publicCmsContent(publication.content)).some(([reference]) => reference === id)) {
    res.sendStatus(404);
    return;
  }
  serveMedia(state.media.find((file) => file.id === id), res);
}));

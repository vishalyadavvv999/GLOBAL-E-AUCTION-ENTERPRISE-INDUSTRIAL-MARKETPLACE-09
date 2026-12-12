import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { getDbMode } from './store.ts';
import { activeBanners, defaultSiteContent, mediaId, type CmsMedia, type CmsPublication, type CmsRevision, type SiteContent } from '../../src/cms/siteContent.ts';

export type CmsAudit = { id: string; actor: string; at: string; action: string };
export interface CmsState {
  _id: 'website';
  version: number;
  draft: SiteContent;
  published: CmsPublication | null;
  scheduled: CmsPublication | null;
  revisions: CmsRevision[];
  audit: CmsAudit[];
  media: CmsMedia[];
}

export const cmsDirectory = path.resolve(import.meta.dirname, '../data/site-cms');
const stateFile = path.join(cmsDirectory, 'state.json');
const initial = (): CmsState => ({
  _id: 'website', version: 0, draft: structuredClone(defaultSiteContent), published: null, scheduled: null,
  revisions: [], audit: [], media: [],
});
const collection = () => mongoose.connection.db!.collection<CmsState>('websiteContent');

export class CmsConflict extends Error {
  constructor() { super('Content changed in another session. Reload before making further changes.'); }
}

export async function readCms(): Promise<CmsState> {
  if (getDbMode() === 'mongodb') return await collection().findOne({ _id: 'website' }) || initial();
  try {
    return JSON.parse(await fs.readFile(stateFile, 'utf8')) as CmsState;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return initial();
    throw error;
  }
}

type PublicationState = Pick<CmsState, 'published' | 'scheduled' | 'media'>;

export async function readCmsPublication(): Promise<PublicationState> {
  if (getDbMode() === 'mongodb') {
    return await collection().findOne<PublicationState>({ _id: 'website' }, {
      projection: { published: 1, scheduled: 1, media: 1 },
    }) || { published: null, scheduled: null, media: [] };
  }
  return readCms();
}

export function effectivePublication(state: Pick<CmsState, 'published' | 'scheduled'>, now = Date.now()) {
  return state.scheduled && Date.parse(state.scheduled.effectiveAt) <= now ? state.scheduled : state.published;
}

let writes: Promise<unknown> = Promise.resolve();
export function updateCms(version: number, mutator: (state: CmsState) => void): Promise<CmsState> {
  const change = async () => {
    const state = await readCms();
    if (state.version !== version) throw new CmsConflict();
    const current = effectivePublication(state);
    if (current && current === state.scheduled) {
      state.published = current;
      state.scheduled = null;
    }
    mutator(state);
    state.version += 1;
    if (getDbMode() === 'mongodb') {
      if (version === 0) {
        try { await collection().insertOne(state); }
        catch (error) { if ((error as { code?: number }).code === 11000) throw new CmsConflict(); throw error; }
      } else {
        const result = await collection().replaceOne({ _id: 'website', version }, state);
        if (!result.matchedCount) throw new CmsConflict();
      }
    } else {
      await fs.mkdir(cmsDirectory, { recursive: true, mode: 0o700 });
      const temporary = path.join(cmsDirectory, `${randomUUID()}.tmp`);
      await fs.writeFile(temporary, JSON.stringify(state), { mode: 0o600, flag: 'wx' });
      await fs.rename(temporary, stateFile);
    }
    return state;
  };
  if (getDbMode() === 'mongodb') return change();
  const next = writes.then(change, change);
  writes = next.catch(() => undefined);
  return next;
}

export function cmsReferences(content: SiteContent): [string, string][] {
  const refs: [string, string][] = [
    ...content.banners.map((banner): [string, string] => [banner.image, `Banner: ${banner.title || banner.label || banner.id}`]),
    ...content.sections.map((section): [string, string] => [section.image, `Section: ${section.id}`]),
    ...Object.entries(content.pages).flatMap(([key, page]): [string, string][] => [
      [page.socialImage, `Social image: ${key}`], [page.document, `Document: ${key}`],
    ]),
    [content.brand.logo, 'Logo'], [content.brand.favicon, 'Favicon'],
  ];
  return refs.flatMap(([reference, label]) => {
    const id = mediaId(reference);
    return id ? [[id, label]] : [];
  });
}

export function publicCmsContent(content: SiteContent, now = Date.now()): SiteContent {
  const sections = content.sections.filter((section) => section.enabled);
  return { ...content, sections, banners: sections.some((section) => section.id === 'hero') ? activeBanners(content, now) : [] };
}

export function mediaUsage(state: CmsState) {
  const usage: Record<string, string[]> = {};
  const records: [string, SiteContent | undefined][] = [
    ['Draft', state.draft], ['Published', effectivePublication(state)?.content],
    ['Scheduled', state.scheduled?.content],
    ...state.revisions.map((revision): [string, SiteContent] => [`Revision ${revision.id.slice(0, 8)}`, revision.content]),
  ];
  for (const [stage, content] of records) {
    if (!content) continue;
    for (const [id, label] of cmsReferences(content)) (usage[id] ??= []).push(`${stage} · ${label}`);
  }
  return usage;
}

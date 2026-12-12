import {
  blankBanner, builtinHeroImages, cleanSiteLink, defaultSiteContent, emptyPage, mediaId, pageNames, sectionNames,
  type CmsMedia, type PageKey, type SiteContent,
} from '../../src/cms/siteContent.ts';

export class InvalidCmsContent extends Error {}

type Input = Record<string, unknown>;
function record(value: unknown): Input {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Input : {};
}
export function cmsText(value: unknown, max: number) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max) : '';
}
function link(value: unknown, external = false) {
  const text = cmsText(value, 500);
  const safe = cleanSiteLink(text, external);
  if (text && !safe) throw new InvalidCmsContent('Use an HTTPS URL or a public website path.');
  return safe;
}
export function cmsDate(value: unknown) {
  const text = cmsText(value, 40);
  if (!text) return '';
  const date = Date.parse(text);
  if (!Number.isFinite(date) || !/^\d{4}-\d\d-\d\dT/.test(text)) throw new InvalidCmsContent('Enter a valid publication date and time.');
  return new Date(date).toISOString();
}
function boundedNumber(value: unknown, fallback: number, min: number, max: number) {
  return Number.isInteger(value) ? Math.min(max, Math.max(min, Number(value))) : fallback;
}

export function validateCms(value: unknown, media: CmsMedia[], publishing = false): SiteContent {
  const raw = record(value);
  const defaults = defaultSiteContent;
  const library = new Map(media.map((file) => [file.id, file]));
  function asset(value: unknown, kind: 'image' | 'pdf', allowBuiltin = false) {
    const reference = cmsText(value, 45);
    if (!reference) return '';
    if (allowBuiltin && (builtinHeroImages as readonly string[]).includes(reference)) return reference;
    const file = library.get(mediaId(reference) || '');
    if (!file || (kind === 'image' ? !file.mime.startsWith('image/') : file.mime !== 'application/pdf')) {
      throw new InvalidCmsContent(`Choose a valid ${kind} from the website media library.`);
    }
    return reference;
  }

  const bannerIds = new Set<string>();
  const banners = (Array.isArray(raw.banners) ? raw.banners : defaults.banners).slice(0, 30).map((entry) => {
    const row = record(entry);
    const id = cmsText(row.id, 45);
    if (!/^[a-zA-Z0-9-]+$/.test(id) || bannerIds.has(id)) throw new InvalidCmsContent('Banner IDs must be unique.');
    bannerIds.add(id);
    const banner = {
      ...blankBanner(id), image: asset(row.image, 'image', true), alt: cmsText(row.alt, 180),
      label: cmsText(row.label, 65), title: cmsText(row.title, 110), description: cmsText(row.description, 260),
      action: cmsText(row.action, 45), to: link(row.to), enabled: row.enabled === true,
      startsAt: cmsDate(row.startsAt), endsAt: cmsDate(row.endsAt),
    };
    if (banner.startsAt && banner.endsAt && banner.startsAt >= banner.endsAt) {
      throw new InvalidCmsContent('A banner must end after its start time.');
    }
    if (publishing && banner.enabled && (!banner.image || !banner.title || Boolean(banner.action) !== Boolean(banner.to))) {
      throw new InvalidCmsContent('Every enabled banner needs an image and heading. CTA text and destination must be entered together.');
    }
    return banner;
  });

  const requestedSections = (Array.isArray(raw.sections) ? raw.sections.slice(0, 40) : defaults.sections).map(record);
  const orderedSections = new Map<string, Input>();
  for (const row of requestedSections) {
    if (typeof row.id === 'string' && Object.hasOwn(sectionNames, row.id) && !orderedSections.has(row.id)) orderedSections.set(row.id, row);
  }
  const sections = [...orderedSections].map(([key, row]) => {
      const id = key as keyof typeof sectionNames;
      const section = {
        id, enabled: row.enabled === true, title: cmsText(row.title, 110), description: cmsText(row.description, 1400),
        image: asset(row.image, 'image'), action: cmsText(row.action, 45), to: link(row.to),
        items: Array.isArray(row.items) ? [...new Set(row.items.map((item) => cmsText(item, 160)).filter(Boolean))].slice(0, 16) : [],
        limit: boundedNumber(row.limit, defaults.sections.find((entry) => entry.id === id)!.limit, 1, 16),
      };
      if (publishing && section.enabled && ['promotion', 'announcement', 'business'].includes(id) &&
        (!section.title || !section.description || Boolean(section.action) !== Boolean(section.to))) {
        throw new InvalidCmsContent(`Complete the title, text and any CTA fields for ${sectionNames[id]}.`);
      }
      return section;
    });

  const sourcePages = record(raw.pages);
  const pages = Object.fromEntries((Object.keys(pageNames) as PageKey[]).map((key) => {
    const row = record(sourcePages[key] || emptyPage());
    return [key, {
      title: cmsText(row.title, 140), body: cmsText(row.body, 7000), document: asset(row.document, 'pdf'),
      seoTitle: cmsText(row.seoTitle, 75), description: cmsText(row.description, 180),
      socialImage: asset(row.socialImage, 'image'), canonical: link(row.canonical), noIndex: row.noIndex === true,
    }];
  })) as SiteContent['pages'];

  const brand = record(raw.brand);
  const email = cmsText(brand.email, 140);
  const phone = cmsText(brand.phone, 40);
  if ((email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
    (phone && !/^[+\d().\s-]{8,40}$/.test(phone))) throw new InvalidCmsContent('Enter a valid public email and phone number.');

  return {
    interval: defaults.interval, banners, sections, pages,
    brand: {
      logo: asset(brand.logo, 'image'), favicon: asset(brand.favicon, 'image'), footerText: cmsText(brand.footerText, 320),
      email, phone, address: cmsText(brand.address, 350), announcement: cmsText(brand.announcement, 260), launchNotice: cmsText(brand.launchNotice, 260),
      linkedIn: link(brand.linkedIn, true), facebook: link(brand.facebook, true), youtube: link(brand.youtube, true),
      palette: brand.palette === 'steel' ? 'steel' : 'navy',
    },
  };
}

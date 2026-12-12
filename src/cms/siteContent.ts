export const defaultBannerCopy = [
  {
    image: 'plant',
    label: 'Industrial B2B marketplace',
    title: 'Connecting Industries. Enabling Global Trade.',
    description: 'Source machinery, metals and factory supplies directly from industrial businesses across India.',
    action: 'Explore marketplace',
    to: '/marketplace',
  },
  {
    image: 'machinery',
    label: 'Machinery & CNC',
    title: 'Precision machinery for the production floor.',
    description: 'Explore CNC machining centres, turning equipment and heavy machinery for your next installation.',
    action: 'Browse machinery',
    to: '/marketplace?type=machinery',
  },
  {
    image: 'scrap',
    label: 'Metals & industrial scrap',
    title: 'Source steel, copper and aluminium in bulk.',
    description: 'Compare ferrous and non-ferrous materials by grade, lot size and location. Enquire directly with suppliers.',
    action: 'Browse scrap and metals',
    to: '/marketplace?type=scrap',
  },
  {
    image: 'electrical',
    label: 'Power & electrical equipment',
    title: 'Find equipment for industrial power systems.',
    description: 'Browse transformers, switchgear, industrial cables and more for facilities and production lines.',
    action: 'Browse electrical equipment',
    to: '/marketplace?category=electrical-items',
  },
  {
    image: 'logistics',
    label: 'International sourcing',
    title: 'Connect your next project with Indian suppliers.',
    description: 'Discuss export capability, lead times and delivery terms directly with suppliers, and explore inspection and logistics support.',
    action: 'Explore logistics support',
    to: '/logistics-inspection',
  },
];

export const pageNames = {
  '/': 'Homepage', '/about': 'About Us', '/contact': 'Contact Us', '/services': 'Our Services',
  '/buyer-guide': 'Buyer Guide', '/seller-guide': 'Seller Guide', '/faq': 'Frequently Asked Questions',
  '/terms': 'Terms and Conditions', '/privacy': 'Privacy Policy',
} as const;
export type PageKey = keyof typeof pageNames;
export const legalPages = ['/terms', '/privacy'] as const;
export const sectionNames = {
  hero: 'Hero banners', trust: 'Business trust', categories: 'Featured categories', featured: 'Product catalogue',
  recent: 'Recently added products', machinery: 'Machinery', scrap: 'Scrap and surplus',
  suppliers: 'Verified suppliers', guide: 'How it works', schedule: 'Auction schedule',
  auction: 'Auction introduction', promotion: 'Promotional banner', announcement: 'Homepage announcement', business: 'Business information',
} as const;
export type SectionKey = keyof typeof sectionNames;
export type CmsBanner = {
  id: string; image: string; alt: string; label: string; title: string; description: string;
  action: string; to: string; enabled: boolean; startsAt: string; endsAt: string;
};
export type CmsSection = {
  id: SectionKey; enabled: boolean; title: string; description: string; image: string;
  action: string; to: string; items: string[]; limit: number;
};
export type PageContent = {
  title: string; body: string; document: string; seoTitle: string; description: string;
  socialImage: string; canonical: string; noIndex: boolean;
};
export type SiteContent = {
  interval: number; banners: CmsBanner[]; sections: CmsSection[];
  pages: Record<PageKey, PageContent>;
  brand: {
    logo: string; favicon: string; footerText: string; email: string; phone: string; address: string;
    announcement: string; launchNotice: string; linkedIn: string; facebook: string; youtube: string; palette: 'navy' | 'steel';
  };
};
export type CmsMedia = {
  id: string; name: string; mime: string; alt: string; bytes: number; originalBytes: number;
  width?: number; height?: number; uploadedAt: string;
};
export type CmsRevision = { id: string; at: string; actor: string; action: string; content: SiteContent };
export type CmsPublication = { id: string; at: string; effectiveAt: string; actor: string; content: SiteContent; imageAlt: Record<string, string> };
export type PublicContent = { content: SiteContent; imageAlt: Record<string, string> };
export type CmsWorkspace = {
  version: number; draft: SiteContent; revisions: Omit<CmsRevision, 'content'>[];
  published: Omit<CmsPublication, 'content' | 'imageAlt'> | null; scheduled: Omit<CmsPublication, 'content' | 'imageAlt'> | null;
  media: CmsMedia[]; audit: { id: string; actor: string; at: string; action: string }[]; usage: Record<string, string[]>; canPublish: boolean;
};
export const builtinHeroImages = ['plant', 'machinery', 'scrap', 'electrical', 'logistics'] as const;
export const publicMediaUrl = (id: string) => `/api/site-media/${encodeURIComponent(id)}`;
export const previewMediaUrl = (id: string) => `/api/admin/site-cms/media/${encodeURIComponent(id)}`;
export const blankBanner = (id: string): CmsBanner => ({
  id, image: '', alt: '', label: '', title: '', description: '', action: '', to: '', enabled: false, startsAt: '', endsAt: '',
});
export const mediaRef = (id: string) => `media:${id}`;
export const mediaId = (reference: string) => /^media:([a-f0-9-]{36})$/.exec(reference)?.[1];
export const emptyPage = (): PageContent => ({
  title: '', body: '', document: '', seoTitle: '', description: '', socialImage: '', canonical: '', noIndex: false,
});

export const defaultSiteContent: SiteContent = {
  interval: 5000,
  banners: defaultBannerCopy.map((banner) => ({ ...blankBanner(banner.image), ...banner, enabled: true })),
  sections: (Object.keys(sectionNames) as SectionKey[]).map((id) => ({
    id, enabled: ['hero', 'categories', 'featured', 'recent', 'suppliers'].includes(id), title: '', description: '', image: '',
    action: '', to: '', items: [], limit: id === 'categories' ? 6 : ['machinery', 'scrap', 'schedule'].includes(id) ? 2 : 4,
  })),
  pages: Object.fromEntries(Object.keys(pageNames).map((key) => [key, emptyPage()])) as SiteContent['pages'],
  brand: { logo: '', favicon: '', footerText: '', email: '', phone: '', address: '', announcement: '', launchNotice: '', linkedIn: '', facebook: '', youtube: '', palette: 'navy' },
};

export function activeBanners(content: SiteContent, now: number) {
  return content.banners.filter((banner) => banner.enabled &&
    (!banner.startsAt || Date.parse(banner.startsAt) <= now) && (!banner.endsAt || Date.parse(banner.endsAt) > now)).slice(0, 5);
}

export function cleanSiteLink(value: string, externalOnly = false): string {
  if (!value || /[\\\u0000-\u0020\u007f]/.test(value)) return '';
  if (!externalOnly && /^\/(?!\/)/.test(value) && !/^\/(?:api|dashboard|cms-preview|login|register)(?:[/?#]|$)/i.test(value)) {
    try {
      const decoded = decodeURIComponent(value);
      if (/^\/\//.test(decoded) || /[\\\u0000-\u001f]/.test(decoded)) return '';
      return value;
    } catch { return ''; }
  }
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Invalid destination. */ }
  return '';
}

export const heroPhotoUrl = (image: string, width: number) => `/home/hero/${image}-${width}.webp`;
export const heroPhotoSizes = '(max-width: 640px) calc(100vw - 32px), (max-width: 1080px) calc(100vw - 44px), (max-width: 1540px) calc(100vw - 64px), 1480px';
export const heroPhotoSrcSet = (image: string) => `${heroPhotoUrl(image, 960)} 960w, ${heroPhotoUrl(image, 1920)} 1920w`;

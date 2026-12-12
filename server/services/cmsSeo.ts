import type { Request, Response } from 'express';
import { effectivePublication, readCmsPublication } from '../db/siteContentStore.ts';
import { activeBanners, builtinHeroImages, defaultSiteContent, heroPhotoSizes, heroPhotoSrcSet, heroPhotoUrl, mediaId, pageNames, publicMediaUrl, type PageKey, type SiteContent } from '../../src/cms/siteContent.ts';

const baseRoutes = ['/', '/about', '/contact', '/services', '/marketplace', '/categories', '/auctions', '/live-auctions', '/upcoming-auctions', '/logistics-inspection', '/sell-through-global'];
const isPrivate = (path: string) => /^\/(dashboard|api|cms-preview|login|register|post-ad|bulk-upload|compare)(?:\/|$)/i.test(path);
export const privateContent = (req: Request, res: Response, next: () => void) => {
  if (isPrivate(req.path) && !req.path.startsWith('/api/site-media/')) res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!)
);
function origin(req: Request) {
  const configured = process.env.PUBLIC_SITE_ORIGIN;
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin;
    } catch { /* Fall back to the request origin for a malformed setting. */ }
  }
  const host = req.get('host') || '';
  return /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(host) ? `${req.secure ? 'https' : 'http'}://${host}` : 'https://www.globaleauctions.in';
}
async function publicContent(): Promise<SiteContent> {
  return effectivePublication(await readCmsPublication())?.content || defaultSiteContent;
}
const publicPage = (site: SiteContent, pathname: string) => {
  if (!Object.hasOwn(pageNames, pathname)) return undefined;
  return site.pages[pathname as PageKey];
};

export async function sitemap(req: Request, res: Response) {
  const site = await publicContent();
  const root = origin(req);
  const paths = new Set([...baseRoutes, ...Object.entries(site.pages).filter(([, page]) => page.body || page.document).map(([route]) => route)]);
  const urls = [...paths].flatMap((route) => {
    const page = publicPage(site, route);
    if (page?.noIndex) return [];
    const resolved = new URL(page?.canonical || route, root);
    return resolved.origin === root && !isPrivate(resolved.pathname) ? [resolved.href] : [];
  });
  res.type('application/xml').set('Cache-Control', 'no-cache').send(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...new Set(urls)].map((url) => `<url><loc>${escapeHtml(url)}</loc></url>`).join('')}</urlset>`
  );
}

export function robots(req: Request, res: Response) {
  res.type('text/plain').send(`User-agent: *\nAllow: /api/site-media/\nDisallow: /api/\nDisallow: /cms-preview\nDisallow: /dashboard\nDisallow: /login\nDisallow: /register\nDisallow: /post-ad\nDisallow: /bulk-upload\nDisallow: /compare\nSitemap: ${origin(req)}/sitemap.xml\n`);
}

export async function renderWebsiteDocument(html: string, req: Request, res: Response) {
  if (isPrivate(req.path)) return html.replace('</head>', '<meta name="robots" content="noindex,nofollow" /></head>');
  const site = await publicContent();
  const pathname = req.path === '/' ? '/' : req.path.replace(/\/$/, '');
  const page = publicPage(site, pathname);
  const root = origin(req);
  const title = page?.seoTitle || page?.title || (page && pathname !== '/' ? `${pageNames[pathname as PageKey]} | Global E-Marketplace` : '');
  const metadata: string[] = [];
  if (pathname === '/' && site.sections.some(({ id, enabled }) => id === 'hero' && enabled)) {
    const first = activeBanners(site, Date.now()).find(({ image, title }) => image && title);
    const id = first && mediaId(first.image);
    if (id) metadata.push(`<link rel="preload" as="image" fetchpriority="high" href="${publicMediaUrl(id)}" />`);
    else if (first && builtinHeroImages.some((image) => image === first.image)) {
      metadata.push(
        `<link rel="preload" as="image" fetchpriority="high" media="(max-width: 640px)" href="${heroPhotoUrl(first.image, 640)}" />`,
        `<link rel="preload" as="image" fetchpriority="high" media="(width > 640px)" imagesrcset="${heroPhotoSrcSet(first.image)}" imagesizes="${heroPhotoSizes}" />`,
      );
    }
  }
  const metatag = (kind: 'name' | 'property', name: string, value: string) =>
    `<meta ${kind}="${name}" content="${escapeHtml(value)}" />`;
  if (title) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(title)}</title>`);
    html = html.replace(/<meta\b[^>]*property="og:title"[^>]*\/?\s*>/i, '');
    metadata.push(metatag('property', 'og:title', title));
  }
  if (page?.description) {
    html = html.replace(/<meta\b[^>]*(?:name="description"|property="og:description")[^>]*\/?\s*>/gi, '');
    metadata.push(metatag('name', 'description', page.description), metatag('property', 'og:description', page.description));
  }
  const unpublished = page && !baseRoutes.includes(pathname) && !page.body && !page.document;
  if ((page || baseRoutes.includes(pathname)) && !unpublished) {
    const canonical = new URL(page?.canonical || pathname, root).href;
    metadata.push(`<link rel="canonical" href="${escapeHtml(canonical)}" />`, metatag('property', 'og:url', canonical));
  }
  const image = page && mediaId(page.socialImage);
  if (image) metadata.push(metatag('property', 'og:image', new URL(publicMediaUrl(image), root).href));
  if (page?.noIndex || unpublished) {
    res.set('X-Robots-Tag', 'noindex, follow');
    metadata.push(metatag('name', 'robots', 'noindex,follow'));
  }
  const favicon = mediaId(site.brand.favicon);
  if (favicon) {
    html = html.replace(/<link\b[^>]*rel="icon"[^>]*>/i, '');
    metadata.push(`<link rel="icon" type="image/webp" href="${publicMediaUrl(favicon)}" />`);
  }
  return html.replace('</head>', () => `${metadata.join('\n')}\n</head>`);
}

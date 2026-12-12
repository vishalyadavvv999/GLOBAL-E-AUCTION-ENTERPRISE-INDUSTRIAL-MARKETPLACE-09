import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import type { AdminContactInfo } from '../types';
import { mediaId, pageNames, publicMediaUrl, type PageKey } from './siteContent';
import { useSiteAsset, useSiteContent } from './SiteContentProvider';

export function useWebsiteContact(contact: AdminContactInfo): AdminContactInfo {
  const { content: { brand } } = useSiteContent();
  return {
    ...contact, address: brand.address || contact.address,
    phone: brand.phone || contact.phone, email: brand.email || contact.email,
  };
}

export function PageBody({ page }: { page: PageKey }) {
  const { content } = useSiteContent();
  const record = content.pages[page];
  const document = useSiteAsset(record.document);
  return <>
    {record.body && <div className="mt-4 space-y-4 leading-relaxed text-[#40566c]">{record.body.split(/\n\s*\n/)
      .map((paragraph, index) => <p key={index} className="whitespace-pre-line">{paragraph}</p>)}</div>}
    {document.url && <p className="mt-4"><a className="gem-text-link" href={document.url}>Download document (PDF)</a></p>}
  </>;
}

export function WebsitePage({ page, fallback }: { page: PageKey; fallback?: ReactNode }) {
  const { content } = useSiteContent();
  const record = content.pages[page];
  if (!(record.title || record.body || record.document) && fallback) return <>{fallback}</>;
  return <section className="gem-wrap py-8 sm:py-12">
    <div className="max-w-3xl rounded-xl border border-slate-200 bg-white p-6 sm:p-9">
      <h1 className="text-2xl font-extrabold text-[#10243A] sm:text-3xl">{record.title || pageNames[page]}</h1>
      <PageBody page={page} />
      {!record.body && !record.document && <p className="mt-4">This page has not been published.</p>}
    </div>
  </section>;
}

const defaultTitle = 'GLOBAL E-MARKETPLACE — India’s Industrial Marketplace for Smarter Trade';
const defaultDescription = 'Source machinery, scrap and industrial equipment through Global E-Marketplace.';
const indexable = new Set(['/', '/marketplace', '/auction', '/listing', '/auctions', '/categories', '/live-auctions',
  '/upcoming-auctions', '/sell-through-global', '/logistics-inspection', '/seller', '/request-auction', '/pricing']);

function meta(kind: 'name' | 'property', name: string, value: string) {
  const matches = document.head.querySelectorAll<HTMLMetaElement>(`meta[${kind}="${name}"]`);
  matches.forEach((node) => node.remove());
  if (!value) return;
  const item = document.createElement('meta');
  item.setAttribute(kind, name);
  item.content = value;
  document.head.append(item);
}

export function WebsiteMetadata() {
  const { pathname } = useLocation();
  const { content, preview } = useSiteContent();
  const page = Object.hasOwn(pageNames, pathname) ? content.pages[pathname as PageKey] : undefined;
  useEffect(() => {
    if (preview) return;
    const isPrivate = !page && !indexable.has(pathname) && !/^\/(auction|listing|seller)\//.test(pathname);
    const unlistedPage = page && !['/', '/about', '/contact', '/services'].includes(pathname) && !page.body && !page.document;
    const title = page?.seoTitle || page?.title ||
      (page && pathname !== '/' ? `${pageNames[pathname as PageKey]} | Global E-Marketplace` : defaultTitle);
    const description = page?.description || defaultDescription;
    document.title = title;
    meta('name', 'description', description);
    meta('property', 'og:title', title);
    meta('property', 'og:description', description);
    if (isPrivate || unlistedPage || page?.noIndex) meta('name', 'robots', isPrivate ? 'noindex,nofollow' : 'noindex,follow');
    else meta('name', 'robots', '');
    const currentCanonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const canonical = isPrivate || unlistedPage ? '' : new URL(page?.canonical || pathname, window.location.origin).href;
    if (!canonical) currentCanonical?.remove();
    else if (currentCanonical) currentCanonical.href = canonical;
    else {
      const link = document.createElement('link');
      link.rel = 'canonical';
      link.href = canonical;
      document.head.append(link);
    }
    meta('property', 'og:url', canonical);
    const asset = page && mediaId(page.socialImage);
    meta('property', 'og:image', asset ? new URL(publicMediaUrl(asset), window.location.origin).href : '');
    const favicon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const faviconId = mediaId(content.brand.favicon);
    if (favicon) {
      favicon.href = faviconId ? publicMediaUrl(faviconId) : '/favicon.svg';
      favicon.type = faviconId ? 'image/webp' : 'image/svg+xml';
    }
  }, [content.brand.favicon, page, pathname, preview]);
  return null;
}

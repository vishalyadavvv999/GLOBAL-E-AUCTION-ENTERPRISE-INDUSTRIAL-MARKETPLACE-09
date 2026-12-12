export const isReadOnlyDemo = import.meta.env.VITE_READ_ONLY_DEMO === 'true';

export function isDemoBrowsePath(pathname: string) {
  return ['/', '/marketplace', '/categories', '/compare', '/about', '/services', '/buyer-guide', '/seller-guide', '/faq', '/terms', '/privacy', '/favicon.svg'].includes(pathname)
    || /^\/listing\/[^/]+$/.test(pathname);
}

export function demoLabel(label: string, href: string) {
  return isReadOnlyDemo && !isDemoBrowsePath(href) ? `${label} · unavailable` : label;
}

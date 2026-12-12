import { isReadOnlyDemo } from '../demo/readOnly';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiClient } from '../services/apiClient';
import { defaultSiteContent, mediaId, previewMediaUrl, publicMediaUrl, type PublicContent } from './siteContent';

const defaults: PublicContent = { content: defaultSiteContent, imageAlt: {} };
const Context = createContext({ ...defaults, preview: false });
export const useSiteContent = () => useContext(Context);

export function useSiteAsset(reference: string) {
  const { preview, imageAlt } = useSiteContent();
  const id = mediaId(reference);
  return { url: id ? (preview ? previewMediaUrl(id) : publicMediaUrl(id)) : '', alt: id ? imageAlt[id] || '' : '' };
}

export function SiteContentProvider({ children, preview = false }: { children: ReactNode; preview?: boolean }) {
  const [data, setData] = useState<PublicContent | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (isReadOnlyDemo) return;
    const controller = new AbortController();
    const load = () => {
      void apiClient.get<PublicContent>(preview ? '/admin/site-cms/preview' : '/site-content', { signal: controller.signal })
        .then(({ data }) => {
          if (!controller.signal.aborted) setData(data);
        }, () => {
          if (!controller.signal.aborted && preview) setError('Sign in with website content permission to preview this draft.');
        });
    };
    load();
    const timer = preview ? undefined : window.setInterval(() => { if (!document.hidden) load(); }, 15000);
    if (!preview) window.addEventListener('focus', load);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [preview]);
  if (preview && !data) return <p role={error ? 'alert' : 'status'} className="p-6">{error || 'Loading draft preview…'}</p>;
  return <Context.Provider value={{ ...(data || defaults), preview }}>{children}</Context.Provider>;
}

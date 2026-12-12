import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Eye, GripVertical, Plus, Save, Upload } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import { auctionService } from '../../services/auctionService';
import { authService } from '../../services/authService';
import { listingService } from '../../services/listingService';
import {
  activeBanners, blankBanner, builtinHeroImages, mediaRef, pageNames, previewMediaUrl, sectionNames,
  type CmsBanner, type CmsMedia, type CmsSection, type CmsWorkspace, type PageKey, type SiteContent,
} from '../../cms/siteContent';
import './website-content.css';

const endpoint = '/admin/site-cms';
const tabs = ['Banners', 'Homepage sections', 'Website pages', 'Branding', 'Media library', 'Publishing'] as const;
type Tab = typeof tabs[number];
type Item = { id: string; label: string; type?: string };
type Options = { categories: Item[]; products: Item[]; suppliers: Item[]; schedule: Item[] };
const errorMessage = (error: unknown) => (error as { message?: string })?.message || 'The content request failed.';
const localDate = (iso: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const isoDate = (local: string) => local ? new Date(local).toISOString() : '';
const formatDate = (iso: string) => new Date(iso).toLocaleString();
const fileSize = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;

function Text({ label, value, onChange, max = 140, multiline = false }: {
  label: string; value: string; onChange: (value: string) => void; max?: number; multiline?: boolean;
}) {
  const attributes = { value, maxLength: max, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value) };
  return <label>{label}{multiline ? <textarea {...attributes} rows={max > 2000 ? 12 : 3} /> : <input {...attributes} />}</label>;
}

function Button({ children, onClick, primary = false, disabled = false, label }: {
  children: ReactNode; onClick: () => void; primary?: boolean; disabled?: boolean; label?: string;
}) {
  return <button type="button" className={`wcm-button${primary ? ' wcm-primary' : ''}`} disabled={disabled} onClick={onClick} aria-label={label}>{children}</button>;
}

function MediaPicker({ label, media, value, set, kind = 'image', builtins = false }: {
  label: string; media: CmsMedia[]; value: string; set: (value: string) => void; kind?: 'image' | 'pdf'; builtins?: boolean;
}) {
  return <label>{label}<select value={value} onChange={(event) => set(event.target.value)}>
    <option value="">None</option>
    {builtins && builtinHeroImages.map((id) => <option key={id} value={id}>{id} (existing brand image)</option>)}
    {media.filter((file) => kind === 'pdf' ? file.mime === 'application/pdf' : file.mime === 'image/webp')
      .map((file) => <option value={mediaRef(file.id)} key={file.id}>{file.name}</option>)}
  </select></label>;
}

function ImageUpload({ label, busy, onUpload }: { label: string; busy: boolean; onUpload: (file: File) => void }) {
  return <label><span className="wcm-row"><Upload size={16} aria-hidden="true" /> {label}</span>
    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (file) onUpload(file);
    }} />
  </label>;
}

function move<T>(items: T[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

function OrderButtons({ name, index, length, reorder }: { name: string; index: number; length: number; reorder: (from: number, to: number) => void }) {
  return <div className="wcm-row wcm-order">
    <Button label={`Move ${name} up`} disabled={index === 0} onClick={() => reorder(index, index - 1)}><ArrowUp size={16} /></Button>
    <Button label={`Move ${name} down`} disabled={index === length - 1} onClick={() => reorder(index, index + 1)}><ArrowDown size={16} /></Button>
  </div>;
}

function BannerFields({ banner, media, set }: { banner: CmsBanner; media: CmsMedia[]; set: (value: CmsBanner) => void }) {
  const patch = (updates: Partial<CmsBanner>) => set({ ...banner, ...updates });
  const file = media.find(({ id }) => mediaRef(id) === banner.image);
  return <div className="wcm-grid">
    <MediaPicker label="Banner image" value={banner.image} media={media} builtins set={(image) => patch({ image })} />
    <Text label="Alternative text override" max={180} value={banner.alt} onChange={(alt) => patch({ alt })} />
    <Text label="Eyebrow" max={65} value={banner.label} onChange={(label) => patch({ label })} />
    <Text label="Banner heading" max={110} value={banner.title} onChange={(title) => patch({ title })} />
    <Text label="Description" max={260} multiline value={banner.description} onChange={(description) => patch({ description })} />
    <div className="wcm-grid">
      <Text label="CTA text" max={45} value={banner.action} onChange={(action) => patch({ action })} />
      <Text label="CTA destination" max={500} value={banner.to} onChange={(to) => patch({ to })} />
    </div>
    <label>Visible from (local time)<input type="datetime-local" value={localDate(banner.startsAt)} onChange={(event) => patch({ startsAt: isoDate(event.target.value) })} /></label>
    <label>Visible until (local time)<input type="datetime-local" value={localDate(banner.endsAt)} onChange={(event) => patch({ endsAt: isoDate(event.target.value) })} /></label>
    <label className="wcm-check"><input type="checkbox" checked={banner.enabled} onChange={(event) => patch({ enabled: event.target.checked })} /> Enable this banner</label>
    {banner.image && <img className="wcm-thumbnail" src={file ? previewMediaUrl(file.id) : `/home/hero/${banner.image}-640.webp`} alt={banner.alt || file?.alt || ''} />}
  </div>;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function MediaCard({ file, usage, onAlt, onDelete, busy }: {
  file: CmsMedia; usage: string[]; onAlt: (alt: string) => void; onDelete: () => void; busy: boolean;
}) {
  const [alt, setAlt] = useState(file.alt);
  const isImage = file.mime === 'image/webp';
  return <article className="wcm-media-card">
    {isImage ? <img src={previewMediaUrl(file.id)} alt={file.alt} loading="lazy" /> :
      <a className="wcm-document" href={previewMediaUrl(file.id)}>Download PDF</a>}
    <h3>{file.name}</h3>
    <p>{isImage ? `WebP · ${file.width} × ${file.height}` : 'PDF'} · {fileSize(file.bytes)}</p>
    {isImage && <p>Original upload: {fileSize(file.originalBytes)}</p>}
    <p>Added {formatDate(file.uploadedAt)}</p>
    {isImage && <><Text label="Alternative text" value={alt} max={180} onChange={setAlt} />
      <Button disabled={busy || alt === file.alt} onClick={() => onAlt(alt)}>Save alternative text</Button></>}
    {usage.length ? <details><summary>{usage.length} usage references</summary><ul>{[...new Set(usage)].map((reference) => <li key={reference}>{reference}</li>)}</ul></details> :
      <Button disabled={busy} onClick={onDelete}>Delete unused file</Button>}
  </article>;
}

const collectionSections = new Set(['categories', 'featured', 'recent', 'machinery', 'scrap', 'suppliers', 'schedule']);
const promotionSections = new Set(['promotion', 'announcement', 'business']);

function SectionFields({ section, options, media, set }: {
  section: CmsSection; options: Options | null; media: CmsMedia[]; set: (section: CmsSection) => void;
}) {
  const patch = (updated: Partial<CmsSection>) => set({ ...section, ...updated });
  const [pick, setPick] = useState('');
  const products = options?.products || [];
  const choices = section.id === 'categories' || section.id === 'suppliers' || section.id === 'schedule' ? options?.[section.id] || []
    : products.filter((item) => section.id === 'machinery' ? item.type === 'machinery'
      : section.id !== 'scrap' || item.type === 'scrap' || item.type === 'surplus');
  const name = (id: string) => choices.find((item) => item.id === id)?.label || id;
  const promotion = promotionSections.has(section.id);
  return <div className="wcm-grid">
    <label className="wcm-check"><input type="checkbox" checked={section.enabled} onChange={(event) => patch({ enabled: event.target.checked })} /> Show on homepage</label>
    {!['hero', 'trust'].includes(section.id) && <Text label="Display heading" value={section.title} onChange={(title) => patch({ title })} />}
    {(promotion || section.id === 'auction') && <Text label="Section text" value={section.description} max={1400} multiline onChange={(description) => patch({ description })} />}
    {(promotion || ['machinery', 'scrap'].includes(section.id)) && <MediaPicker label="Section image" media={media} value={section.image} set={(image) => patch({ image })} />}
    {promotion && <>
      <Text label="CTA text" value={section.action} max={45} onChange={(action) => patch({ action })} />
      <Text label="CTA destination" value={section.to} max={500} onChange={(to) => patch({ to })} />
    </>}
    {section.id === 'schedule' && <p className="wcm-muted wcm-full">Choose which live and upcoming auctions to show. Dates and bidding details come from the official auction records.</p>}
    {collectionSections.has(section.id) && <>
      <label>Maximum records<input type="number" min={1} max={16} value={section.limit}
        onChange={(event) => patch({ limit: Number(event.target.value) })} /></label>
      <div className="wcm-full">
        <label>{options ? 'Choose a record' : 'Available records'}<select value={pick} onChange={(event) => setPick(event.target.value)} disabled={!options}>
          <option value="">{options ? 'Select a record' : 'Record directory unavailable or loading'}</option>
          {choices.filter((entry) => !section.items.includes(entry.id)).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        <Button disabled={!pick || section.items.length >= 16} onClick={() => { patch({ items: [...section.items, pick] }); setPick(''); }}>Add record</Button>
        <p className="wcm-muted">{section.items.length ? 'Selected records appear in this order when publicly eligible.' : 'Without selections, this section uses its default public collection.'}</p>
        {section.items.map((id, index) => <div className="wcm-resource wcm-row" key={id}><span>{name(id)}</span>
          <OrderButtons name={name(id)} index={index} length={section.items.length} reorder={(from, to) => patch({ items: move(section.items, from, to) })} />
          <Button onClick={() => patch({ items: section.items.filter((entry) => entry !== id) })}>Remove</Button>
        </div>)}
      </div>
    </>}
  </div>;
}

export function WebsiteContentWorkspace() {
  const [data, setData] = useState<CmsWorkspace>();
  const [draft, setDraft] = useState<SiteContent>();
  const [tab, setTab] = useState<Tab>('Banners');
  const [pageKey, setPageKey] = useState<PageKey>('/about');
  const [options, setOptions] = useState<Options | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [schedule, setSchedule] = useState('');
  const [legal, setLegal] = useState(false);
  const [preview, setPreview] = useState<'desktop' | 'mobile'>();
  const [previewPage, setPreviewPage] = useState<PageKey>('/');
  const [mediaType, setMediaType] = useState('all');
  const [mediaQuery, setMediaQuery] = useState('');
  const [uploadAlt, setUploadAlt] = useState('');
  const [confirmation, setConfirmation] = useState<{ title: string; message: string; action: () => void }>();
  const modal = useRef<HTMLDialogElement>(null);
  const dragged = useRef<number | undefined>(undefined);
  const dirty = Boolean(draft && data && JSON.stringify(draft) !== JSON.stringify(data.draft));

  function apply(value: CmsWorkspace, preserve = false) {
    setData(value);
    if (!preserve) setDraft(value.draft);
  }

  async function load() {
    setError('');
    setOptions(null);
    try { apply((await apiClient.get<CmsWorkspace>(endpoint)).data); }
    catch (error) { setError(errorMessage(error)); }
  }

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (tab !== 'Homepage sections' || options) return;
    Promise.allSettled([
      adminService.listCategories(), listingService.list({ status: 'active', moderationStatus: 'approved' }),
      authService.listVerifiedSellers(), auctionService.listBundle(),
    ]).then(([categories, products, suppliers, auctions]) => {
      setOptions({
        categories: categories.status === 'fulfilled' ? categories.value.map((item) => ({ id: item.slug, label: item.name })) : [],
        products: products.status === 'fulfilled' ? products.value.map((item) => ({ id: item.id, label: item.title, type: item.listingType })) : [],
        suppliers: suppliers.status === 'fulfilled' ? suppliers.value.filter((item) => item.status === 'verified').map((item) => ({ id: item.id, label: item.companyName })) : [],
        schedule: auctions.status === 'fulfilled' ? auctions.value.auctions.filter((item) => !item.isSampleData && ['live', 'upcoming'].includes(item.status))
          .map((item) => ({ id: item.id, label: item.title })) : [],
      });
      if ([categories, products, suppliers, auctions].some((result) => result.status === 'rejected')) {
        setError('Some public record directories could not be loaded. Reload the CMS to retry.');
      }
    });
  }, [tab, options]);
  useEffect(() => {
    if (confirmation && modal.current && !modal.current.open) modal.current.showModal();
    if (!confirmation && modal.current?.open) modal.current.close();
  }, [confirmation]);

  async function run(method: 'post' | 'put' | 'patch' | 'delete', path: string, body: object,
    message: string, preserve = false) {
    if (!data || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await apiClient.request<CmsWorkspace>({
        method, url: endpoint + path, data: { version: data.version, ...body },
        ...(method === 'post' && path === '/media' ? { timeout: 25000 } : {}),
      });
      apply(result.data, preserve);
      setNotice(message);
      return result.data;
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function uploadMedia(file: File, alt: string, choose?: (reference: string) => void) {
    if (file.size > 8 * 1024 * 1024) { setError('Choose a file up to 8 MB.'); return false; }
    if (choose && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return false;
    }
    try {
      const dataUrl = await readFile(file);
      const result = await run('post', '/media', { name: file.name, alt, dataUrl },
        choose ? 'Image uploaded and selected. Save your draft to keep the change.' : 'Website media uploaded.', true);
      if (!result) return false;
      if (choose) choose(mediaRef(result.media[0].id));
      return true;
    } catch (error) {
      setError(errorMessage(error));
      return false;
    }
  }

  function publish(at = '') {
    confirm(at ? 'Schedule website publication' : 'Publish website',
      at ? `Publish the saved draft at ${formatDate(isoDate(at))}?` : 'Make the saved draft visible on the public website now?',
      () => void run('post', '/publish', { effectiveAt: isoDate(at), approveLegal: legal },
        at ? 'Website publication scheduled.' : 'Website published.').then((value) => {
        if (value) { setLegal(false); setSchedule(''); }
      }));
  }

  function confirm(title: string, message: string, action: () => void) {
    setConfirmation({ title, message, action });
  }

  if (!data || !draft) return <section className="wcm">
    {error ? <div role="alert">{error} <Button onClick={() => void load()}>Retry</Button></div> : <p role="status">Loading website content…</p>}
  </section>;

  const patchBrand = (updates: Partial<SiteContent['brand']>) => setDraft({ ...draft, brand: { ...draft.brand, ...updates } });
  const patchPage = (updates: Partial<SiteContent['pages'][PageKey]>) =>
    setDraft({ ...draft, pages: { ...draft.pages, [pageKey]: { ...draft.pages[pageKey], ...updates } } });
  const reorderBanners = (from: number, to: number) => setDraft({ ...draft, banners: move(draft.banners, from, to) });
  const reorderSections = (from: number, to: number) => setDraft({ ...draft, sections: move(draft.sections, from, to) });
  const page = draft.pages[pageKey];
  const logo = data.media.find((file) => mediaRef(file.id) === draft.brand.logo);
  const media = data.media.filter((file) => file.name.toLowerCase().includes(mediaQuery.toLowerCase().trim()) &&
    (mediaType === 'all' || (mediaType === 'documents' ? file.mime === 'application/pdf' : file.mime.startsWith('image/'))));
  return <section className="wcm" aria-label="Website content management">
    <header className="wcm-header">
      <div><p className="wcm-kicker">Website management</p><h2>{tab}</h2>
        <p className="wcm-muted">{dirty ? 'Unsaved changes' : data.version ? 'Draft saved' : 'Using existing website content'}
          {data.published && ` · Published ${formatDate(data.published.effectiveAt)}`}</p></div>
      <div className="wcm-row">
        <Button primary disabled={!dirty || busy} onClick={() => void run('put', '/draft', { content: draft }, 'Draft saved.')}><Save size={16} /> Save draft</Button>
        <Button disabled={dirty || busy} onClick={() => { setPreview('desktop'); setPreviewPage(tab === 'Website pages' ? pageKey : '/'); }}><Eye size={16} /> Preview saved draft</Button>
        {data.canPublish && tab !== 'Publishing' && <Button disabled={dirty || busy} onClick={() => publish()}>Publish now</Button>}
      </div>
    </header>
    <nav className="wcm-tabs" aria-label="Content areas">
      {tabs.map((item) => <button key={item} type="button" aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item}</button>)}
    </nav>
    {error && <div role="alert" className="wcm-error">{error} <Button disabled={busy} onClick={() =>
      confirm('Reload draft', 'Reload the latest saved version and discard unsaved changes in this session.', () => void load())}>Reload latest</Button></div>}
    {notice && <p role="status" className="wcm-notice">{notice}</p>}
    {preview && <section className="wcm-block" aria-label="Draft preview">
      <div className="wcm-toolbar"><h3>Draft preview</h3><div className="wcm-row">
        <Button primary={preview === 'desktop'} onClick={() => setPreview('desktop')}>Desktop</Button>
        <Button primary={preview === 'mobile'} onClick={() => setPreview('mobile')}>Mobile</Button>
        <Button onClick={() => setPreview(undefined)}>Close preview</Button>
      </div></div>
      <label>Preview page<select value={previewPage} onChange={(event) => setPreviewPage(event.target.value as PageKey)}>
        {Object.entries(pageNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select></label>
      <div className="wcm-preview-region"><iframe className={`wcm-preview wcm-preview-${preview}`} title="Website draft preview"
        key={`${data.version}-${previewPage}`} src={`/cms-preview?page=${encodeURIComponent(previewPage)}`} /></div>
    </section>}
    {tab === 'Banners' && <>
      <div className="wcm-toolbar"><p className="wcm-muted">Banners rotate every 5 seconds.</p>
        <p className="wcm-muted">{activeBanners(draft, Date.now()).length} of 5 carousel slots currently in use</p>
        <Button disabled={draft.banners.length >= 30} onClick={() => setDraft({ ...draft, banners: [...draft.banners, blankBanner(crypto.randomUUID())] })}><Plus size={16} /> Add banner</Button>
      </div>
      {draft.banners.length === 0 && <p className="wcm-muted">No banners configured.</p>}
      {draft.banners.map((banner, index) => <article key={banner.id} className="wcm-block"
        onDragOver={(event) => { if (dragged.current !== undefined) event.preventDefault(); }}
        onDrop={(event) => {
          event.preventDefault();
          if (dragged.current !== undefined) reorderBanners(dragged.current, index);
          dragged.current = undefined;
        }}>
        <div className="wcm-toolbar">
          <h3 className="wcm-row"><span className="wcm-drag" draggable onDragStart={(event) => {
            dragged.current = index;
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', banner.id);
          }} onDragEnd={() => { dragged.current = undefined; }} title="Drag to reorder"><GripVertical size={17} /></span>
            {banner.title || 'Untitled banner'} <span className="wcm-chip">{banner.enabled ? 'Enabled' : 'Disabled'}</span></h3>
          <OrderButtons name={banner.title || `banner ${index + 1}`} index={index} length={draft.banners.length} reorder={reorderBanners} />
        </div>
        <details><summary>Edit banner</summary>
          <ImageUpload label="Upload banner image" busy={busy} onUpload={(file) => void uploadMedia(file, banner.alt, (image) =>
            setDraft((current) => current && { ...current, banners: current.banners.map((item) => item.id === banner.id ? { ...item, image } : item) }))} />
          <BannerFields banner={banner} media={data.media} set={(updated) => setDraft({ ...draft, banners: draft.banners.map((item) => item.id === updated.id ? updated : item) })} />
          <Button onClick={() => confirm('Remove banner', 'This removes the banner from the draft. The live site changes after publication.',
            () => setDraft({ ...draft, banners: draft.banners.filter((item) => item.id !== banner.id) }))}>Remove banner</Button>
        </details>
      </article>)}
    </>}
    {tab === 'Homepage sections' && draft.sections.map((section, index) => <article key={section.id} className="wcm-block">
      <div className="wcm-toolbar"><h3>{sectionNames[section.id]} <span className="wcm-chip">{section.enabled ? 'Visible' : 'Hidden'}</span></h3>
        <OrderButtons name={sectionNames[section.id]} index={index} length={draft.sections.length} reorder={reorderSections} /></div>
      <details><summary>Edit section</summary>
        <SectionFields section={section} options={options} media={data.media} set={(updated) =>
          setDraft({ ...draft, sections: draft.sections.map((item) => item.id === updated.id ? updated : item) })} />
      </details>
    </article>)}
    {tab === 'Website pages' && <div className="wcm-block">
      <label>Page<select value={pageKey} onChange={(event) => setPageKey(event.target.value as PageKey)}>
        {Object.entries(pageNames).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
      </select></label>
      {['/terms', '/privacy'].includes(pageKey) && <p className="wcm-notice">Legal content requires explicit management approval before it can go live.</p>}
      <div className="wcm-grid">
        {pageKey !== '/' && <>
          <Text label="Page heading" value={page.title} onChange={(title) => patchPage({ title })} />
          <MediaPicker label="Supporting PDF" value={page.document} media={data.media} kind="pdf" set={(document) => patchPage({ document })} />
          <div className="wcm-full"><Text label="Page copy (plain text)" value={page.body} max={7000} multiline onChange={(body) => patchPage({ body })} /></div>
        </>}
        <Text label="SEO title" value={page.seoTitle} max={75} onChange={(seoTitle) => patchPage({ seoTitle })} />
        <Text label="Meta description" value={page.description} max={180} onChange={(description) => patchPage({ description })} />
        <Text label="Canonical URL" value={page.canonical} max={500} onChange={(canonical) => patchPage({ canonical })} />
        <MediaPicker label="Social sharing image" value={page.socialImage} media={data.media} set={(socialImage) => patchPage({ socialImage })} />
        <label className="wcm-check"><input type="checkbox" checked={page.noIndex} onChange={(event) => patchPage({ noIndex: event.target.checked })} /> Exclude this page from search indexing</label>
      </div>
    </div>}
    {tab === 'Branding' && <div className="wcm-grid wcm-block">
      <MediaPicker label="Logo mark" value={draft.brand.logo} media={data.media} set={(logo) => patchBrand({ logo })} />
      <ImageUpload label="Upload company logo" busy={busy} onUpload={(file) => void uploadMedia(file, '', (logo) =>
        setDraft((current) => current && { ...current, brand: { ...current.brand, logo } }))} />
      {logo && <img className="wcm-thumbnail" alt="Company logo preview" src={previewMediaUrl(logo.id)} />}

      <MediaPicker label="Favicon" value={draft.brand.favicon} media={data.media} set={(favicon) => patchBrand({ favicon })} />
      <label>Approved brand palette<select value={draft.brand.palette} onChange={(event) => patchBrand({ palette: event.target.value as SiteContent['brand']['palette'] })}>
        <option value="navy">Global navy</option><option value="steel">Industrial steel blue</option>
      </select></label>
      <Text label="Public email" value={draft.brand.email} onChange={(email) => patchBrand({ email })} />
      <Text label="Public phone" value={draft.brand.phone} max={40} onChange={(phone) => patchBrand({ phone })} />
      <Text label="Public address" value={draft.brand.address} max={350} multiline onChange={(address) => patchBrand({ address })} />
      <Text label="Footer text" value={draft.brand.footerText} max={320} multiline onChange={(footerText) => patchBrand({ footerText })} />
      <Text label="Website announcement" value={draft.brand.announcement} max={260} onChange={(announcement) => patchBrand({ announcement })} />
      <Text label="Free launch notice" value={draft.brand.launchNotice || ''} max={260} onChange={(launchNotice) => patchBrand({ launchNotice })} />
      <Text label="LinkedIn URL" value={draft.brand.linkedIn} max={500} onChange={(linkedIn) => patchBrand({ linkedIn })} />
      <Text label="Facebook URL" value={draft.brand.facebook} max={500} onChange={(facebook) => patchBrand({ facebook })} />
      <Text label="YouTube URL" value={draft.brand.youtube} max={500} onChange={(youtube) => patchBrand({ youtube })} />
    </div>}
    {tab === 'Media library' && <>
      <section className="wcm-block wcm-grid" aria-label="Upload website media">
        <label><span className="wcm-row"><Upload size={16} /> Upload website media</span><input type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf" disabled={busy} onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file && await uploadMedia(file, uploadAlt)) setUploadAlt('');
          }} /></label>
        <Text label="Alternative text for new image" value={uploadAlt} max={180} onChange={setUploadAlt} />
        <p className="wcm-muted wcm-full">JPEG, PNG, WebP and PDF up to 8 MB. Media becomes public when referenced by published website content.</p>
      </section>
      <div className="wcm-grid wcm-block">
        <Text label="Search files" value={mediaQuery} onChange={setMediaQuery} />
        <label>File type<select value={mediaType} onChange={(event) => setMediaType(event.target.value)}>
          <option value="all">All files</option><option value="images">Images</option><option value="documents">Documents</option>
        </select></label>
      </div>
      {media.length ? <div className="wcm-media-grid">{media.map((file) => <MediaCard key={file.id} file={file} usage={data.usage[file.id] || []} busy={busy}
        onAlt={(alt) => void run('patch', `/media/${file.id}`, { alt }, 'Alternative text saved.', true)}
        onDelete={() => confirm('Delete website file', `Permanently delete ${file.name} from the website media library?`, () =>
          void run('delete', `/media/${file.id}`, {}, 'File deleted.', true))} />)}</div> : <p className="wcm-empty">No matching files.</p>}
    </>}
    {tab === 'Publishing' && <>
      <section className="wcm-block">
        <h3>Publish saved draft</h3>
        <p className="wcm-muted">{data.canPublish ? 'Publish the saved version now or choose when it goes live.' : 'An administrator must approve publication.'}</p>
        {data.scheduled && <div className="wcm-notice wcm-row">Scheduled for {formatDate(data.scheduled.effectiveAt)}
          {data.canPublish && <Button disabled={busy} onClick={() => confirm('Cancel scheduled publication', 'The currently published version will remain live.',
            () => void run('post', '/cancel-schedule', {}, 'Scheduled publication cancelled.', true))}>Cancel schedule</Button>}
        </div>}
        {data.canPublish && <div className="wcm-grid">
          <label>Publish at (optional, local time)<input type="datetime-local" value={schedule} onChange={(event) => setSchedule(event.target.value)} /></label>
          <label className="wcm-check"><input type="checkbox" checked={legal} onChange={(event) => setLegal(event.target.checked)} /> I approve any legal changes on behalf of management</label>
          <div className="wcm-row"><Button primary disabled={busy || dirty} onClick={() => publish(schedule)}>{schedule ? 'Schedule publication' : 'Publish now'}</Button></div>
        </div>}
      </section>
      <section className="wcm-block"><h3>Revision history</h3>
        {data.revisions.length ? <ol>{data.revisions.map((revision) => <li className="wcm-resource wcm-toolbar" key={revision.id}>
          <span><strong>{revision.action}</strong><br /><small>{formatDate(revision.at)} · {revision.actor}</small></span>
          <Button disabled={busy} onClick={() => confirm('Restore revision', 'Replace the current draft with this saved revision. The published website will not change.',
            () => void run('post', `/restore/${revision.id}`, {}, 'Revision restored as a draft.'))}>Restore as draft</Button>
        </li>)}</ol> : <p>No revisions saved.</p>}
      </section>
      <section className="wcm-block"><h3>Website audit log</h3>
        {data.audit.length ? <ol>{data.audit.map((event) => <li className="wcm-resource" key={event.id}>
          <strong>{event.action}</strong> <small> · {formatDate(event.at)} · {event.actor}</small></li>)}</ol> : <p>No changes recorded.</p>}
      </section>
    </>}
    <dialog className="wcm-dialog" ref={modal} onCancel={() => setConfirmation(undefined)} aria-labelledby="website-confirm">
      {confirmation && <><h3 id="website-confirm">{confirmation.title}</h3><p>{confirmation.message}</p>
        <div className="wcm-row"><Button onClick={() => setConfirmation(undefined)}>Cancel</Button>
          <Button primary onClick={() => { const action = confirmation.action; setConfirmation(undefined); action(); }}>Confirm</Button></div></>}
    </dialog>
  </section>;
}

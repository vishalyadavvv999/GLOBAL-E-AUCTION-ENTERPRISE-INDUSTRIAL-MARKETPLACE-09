import { isReadOnlyDemo } from '../../demo/readOnly';
import { useMarketplaceActions } from '../../components/layout/Navbar';
import '../../components/home/home-catalogue.css';
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BadgeCheck, Building2, Gavel, MapPin } from 'lucide-react';
import { HomeListingCard } from '../../components/home/HomeListingCard';
import { HomeAuctionSchedule, HomeTradeGuide } from '../../components/home/HomeTradeSections';
import { useAuth } from '../../context/AuthContext';
import { HomeDiscovery, HomeTrustBar } from '../../components/home/HomeDiscovery';
import type { MarketplaceListing } from '../../types';
import { authService } from '../../services/authService';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useSiteAsset, useSiteContent } from '../../cms/SiteContentProvider';
import type { CmsSection, SectionKey } from '../../cms/siteContent';

const categoriesToShow = [
  ['machinery', 'cnc_vmc_machining_center_1796747360684'],
  ['industrial-scrap', 'scrap_metal_yard_aerial_1796746741263'],
  ['electrical-items', 'motors_switchgear_panel_1796746741774'],
  ['surplus-materials', 'surplus_warehouse_racking_1796367283209'],
  ['industrial-equipment', 'industrial_compressor_factory_1796366789036'],
  ['factory-equipment', 'factory_forklift_crane_1796367284991'],
] as const;

const listingViews = [
  { id: 'featured', label: 'Featured', href: '/marketplace' },
  { id: 'latest', label: 'Latest listings', href: '/marketplace' },
  { id: 'machinery', label: 'Machinery', href: '/marketplace?type=machinery' },
  { id: 'scrap', label: 'Scrap & metals', href: '/marketplace?type=scrap' },
  { id: 'surplus', label: 'Surplus', href: '/marketplace?type=surplus' },
] as const;

function usePublicCollection<T>(fetchItems: () => Promise<T[]>) {
  const [result, setResult] = useState<{ items: T[]; status: 'loading' | 'ready' | 'error' }>({ items: [], status: 'loading' });

  useEffect(() => {
    if (isReadOnlyDemo) return;
    let mounted = true;
    fetchItems().then(
      (items) => { if (mounted) setResult({ items, status: 'ready' }); },
      () => { if (mounted) setResult({ items: [], status: 'error' }); },
    );
    return () => { mounted = false; };
  }, [fetchItems]);

  return result;
}

function ProductShelf({ products, status }: {
  products: MarketplaceListing[];
  status: 'loading' | 'ready' | 'error';
}) {
  if (status === 'loading') {
    return <div className="gem-listing-grid" role="status">
      <span className="sr-only">Loading listings…</span>
      {Array.from({ length: 4 }, (_, i) => <div key={i} className="gem-card-skeleton" aria-hidden="true">
        <div /><span /><span />
      </div>)}
    </div>;
  }
  if (!products.length) return <p className="gem-status" role="status">
    {status === 'error' ? 'Listings are temporarily unavailable.' : 'There are no active listings in this collection.'}
  </p>;
  return <div className="gem-listing-grid">{products.map((listing) => <HomeListingCard key={listing.id} listing={listing} />)}</div>;
}

function curated<T>(items: T[], keys: string[], limit: number, key: (item: T) => string) {
  if (!keys.length) return items.slice(0, limit);
  const match = new Map(items.map((item) => [key(item), item]));
  return keys.flatMap((id) => match.has(id) ? [match.get(id)!] : []).slice(0, limit);
}

function PromoSection({ section }: { section: CmsSection }) {
  const image = useSiteAsset(section.image);
  return <section className="gem-wrap gem-section" aria-label={section.title || undefined}>
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      {image.url && <img src={image.url} alt={image.alt} className="mb-4 max-h-64 rounded-lg object-cover" loading="lazy" />}
      <h2 className="text-xl font-bold">{section.title}</h2>
      <p className="mt-2 whitespace-pre-line">{section.description}</p>
      {section.action && section.to && (section.to.startsWith('/') ?
        <Link to={section.to} className="gem-text-link mt-4">{section.action}<ArrowRight size={16} /></Link> :
        <a href={section.to} className="gem-text-link mt-4">{section.action}<ArrowRight size={16} /></a>)}
    </div>
  </section>;
}

function SectorCard({ section, inventory }: { section: CmsSection; inventory: MarketplaceListing[] }) {
  const image = useSiteAsset(section.image);
  const machinery = section.id === 'machinery';
  const products = inventory.filter((item) => machinery ? item.listingType === 'machinery' :
    item.listingType === 'scrap' || item.listingType === 'surplus');
  return <article>
    <Link className="gem-feature-visual" to={machinery ? '/marketplace?type=machinery' : '/marketplace?type=scrap'}>
      <img src={image.url || (machinery ? '/home/hero/machinery-960.webp' : '/home/hero/scrap-960.webp')}
        alt={image.alt} loading="lazy" decoding="async" />
      <span>{section.title || (machinery ? 'Industrial machinery' : 'Scrap, metals & surplus')} <ArrowUpRight size={18} /></span>
    </Link>
    <ul>{curated(products, section.items, section.limit, (item) => item.id).map((listing) => (
      <li key={listing.id}><Link to={`/listing/${encodeURIComponent(listing.id)}`}>{listing.title}</Link></li>
    ))}</ul>
    {!machinery && <Link className="gem-text-link gem-feature-secondary" to="/marketplace?type=surplus">Browse surplus inventory <ArrowRight size={15} /></Link>}
  </article>;
}

export function HomePage() {
  const { user } = useAuth();
  const primaryActions = useMarketplaceActions();
  const { content } = useSiteContent();
  const sections = content.sections.filter((section) => section.enabled && (!isReadOnlyDemo || section.id !== 'suppliers'));
  const section = (id: SectionKey) => content.sections.find((item) => item.id === id);
  const enabled = (id: SectionKey) => sections.some((item) => item.id === id);
  const text = (id: SectionKey, fallback: string) => section(id)?.title || fallback;
  const buyerRequirements = '/dashboard/buyer?tab=requirements';
  const requirementLink = user?.role === 'both' ? '/dashboard/both?mode=buyer&tab=requirements'
    : user?.role === 'buyer' || !user ? buyerRequirements : '/contact';
  const requirementLabel = requirementLink === '/contact' ? 'Contact the sourcing team' : 'Post your requirement';
  const [selected, setSelected] = useState<(typeof listingViews)[number]['id']>('featured');
  const { listings, listingsLoading, listingsError, categories: publicCategories, categoriesStatus } = useMarketplace();
  const inventory = { items: listingsLoading || listingsError ? [] : listings,
    status: listingsLoading ? 'loading' as const : listingsError ? 'error' as const : 'ready' as const };
  const categories = { items: categoriesStatus === 'ready' ? publicCategories : [], status: categoriesStatus };
  const suppliers = usePublicCollection(authService.listVerifiedSellers);

  const now = Date.now();
  const activeListings = inventory.items.filter((listing) =>
    listing.status === 'active' && !listing.isDeleted &&
    (listing.moderationStatus || 'approved') === 'approved' &&
    (!listing.expiresAt || Date.parse(listing.expiresAt) > now)
  ).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const view = listingViews.find(({ id }) => id === selected) || listingViews[0];
  const featured = section('featured');
  const recent = section('recent');
  const shelf = activeListings.filter((listing) => {
    if (selected === 'featured') return featured?.items.length ||
      (listing.featured && (!listing.featuredUntil || Date.parse(listing.featuredUntil) > now));
    if (selected === 'latest') return true;
    return listing.listingType === selected;
  });
  const products = curated(shelf, selected === 'featured' ? featured?.items || [] : [], featured?.limit || 4, (listing) => listing.id);
  const shelfIds = new Set(enabled('featured') ? products.map((listing) => listing.id) : []);
  const moreRecentProducts = curated(activeListings.filter((listing) => recent?.items.length || !shelfIds.has(listing.id)),
    recent?.items || [], recent?.limit || 4, (listing) => listing.id);
  const featuredCategories = categoriesToShow.flatMap(([slug, image]) => {
    const category = categories.items.find((item) => item.slug === slug);
    return category ? [{ category, image }] : [];
  });
  const categorySettings = section('categories');
  const categoryOptions = categories.items.map((category) => ({ category,
    image: featuredCategories.find((item) => item.category.id === category.id)?.image || '' }));
  const shownCategories = curated(categorySettings?.items.length ? categoryOptions :
    (featuredCategories.length ? featuredCategories : categoryOptions), categorySettings?.items || [],
    categorySettings?.limit || 6, (item) => item.category.slug);
  const supplierSettings = section('suppliers');
  const verifiedSuppliers = curated(suppliers.items.filter((seller) => seller.status === 'verified'),
    supplierSettings?.items || [], supplierSettings?.limit || 4, (seller) => seller.id);
  const blocks: Partial<Record<SectionKey, React.ReactNode>> = {
    hero: <HomeDiscovery />,
    trust: <HomeTrustBar hasSuppliers={enabled('suppliers')} hasInventory={enabled('featured')} />,
    categories: (
      <section id="industrial-categories" aria-labelledby="gem-category-heading" className="gem-wrap gem-section gem-discover">
        <div className="gem-section-head gem-reveal">
          <h2 id="gem-category-heading">{text('categories', 'Explore industrial categories')}</h2>
          <Link to="/categories" className="gem-text-link">All categories <ArrowRight size={17} /></Link>
        </div>
        {shownCategories.length > 0 ? (
          <div className="gem-category-grid">
            {shownCategories.map(({ category, image }) => (
              <Link key={category.id} className="gem-category-card" to={category.slug === "industrial-scrap" ? "/marketplace?type=scrap" : `/marketplace?category=${encodeURIComponent(category.slug)}`}>
                {image ? <img src={`/home/${image}.webp`} alt="" loading="lazy" decoding="async" />
                  : <Building2 aria-hidden="true" size={22} />}
                <span>{category.name}<ArrowUpRight size={16} /></span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="gem-status" role="status">{categories.status === 'loading' ? 'Loading industrial categories…' :
            categories.status === 'error' ? 'The category directory is temporarily unavailable.' : 'No categories are available yet.'}</p>
        )}
      </section>),
    featured: (
      <section id="industrial-inventory" className="gem-inventory" aria-labelledby="gem-inventory-heading">
        <div className="gem-wrap gem-section">
          <div className="gem-section-head gem-reveal">
            <h2 id="gem-inventory-heading">{text('featured', selected === 'latest' ? 'Recently added products' : 'Industrial product catalogue')}</h2>
            <Link to={view.href} className="gem-text-link">Browse listings <ArrowRight size={17} /></Link>
          </div>
          <div className="gem-listing-filters" role="group" aria-label="Choose listing collection">
            {listingViews.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>{label}</button>
            ))}
          </div>
          <span className="sr-only" aria-live="polite">{inventory.status === 'ready' && `${products.length} listings shown for ${view.label}.`}</span>
          <ProductShelf products={products} status={inventory.status} />
        </div>
      </section>),
    recent: (
        <section className="gem-wrap gem-section gem-recent-products" aria-labelledby="gem-recent-heading">
          <div className="gem-section-head gem-reveal">
            <h2 id="gem-recent-heading">{text('recent', 'Recently added products')}</h2>
            <Link className="gem-text-link" to="/marketplace">Browse more <ArrowRight size={17} /></Link>
          </div>
          <ProductShelf products={moreRecentProducts} status={inventory.status} />
        </section>
    ),
    suppliers: (
      <section id="verified-suppliers" className="gem-wrap gem-section" aria-labelledby="gem-suppliers-heading">
        <div className="gem-section-head gem-reveal flex-wrap">
          <h2 id="gem-suppliers-heading">{text('suppliers', 'Verified suppliers & manufacturers')}</h2>
          <Link className="gem-text-link" to="/suppliers">Browse suppliers <ArrowRight size={17} /></Link>
        </div>
        {verifiedSuppliers.length > 0 ? (
          <div className="gem-supplier-grid">
            {verifiedSuppliers.map((seller) => (
              <Link className="gem-supplier-card" key={seller.id} to={`/seller/${encodeURIComponent(seller.id)}`}>
                <span className="gem-supplier-icon"><Building2 size={23} /></span>
                <div>
                  <h3>{seller.companyName}</h3>
                  <span className="gem-supplier-location"><MapPin size={14} />{[seller.city, seller.state].filter(Boolean).join(', ') || 'View company profile'}</span>
                  <span className="gem-supplier-verified"><BadgeCheck size={15} /> Verified supplier</span>
                </div>
                <ArrowUpRight size={16} className="gem-supplier-arrow" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="gem-status" role="status">{suppliers.status === 'loading' ? 'Loading verified suppliers…' :
            suppliers.status === 'error' ? 'The supplier directory is temporarily unavailable.' : 'No verified suppliers are available yet.'}</p>
        )}
      </section>),
    guide: <HomeTradeGuide requirementLink={requirementLink} requirementLabel={requirementLabel}
      hasSuppliers={enabled('suppliers')} hasInventory={enabled('featured')} title={text('guide', 'How it works')} />,
    schedule: <HomeAuctionSchedule title={text('schedule', 'Live & upcoming auctions')}
      selected={section('schedule')?.items || []} limit={section('schedule')?.limit || 2} />,
    auction: (
      <section className="gem-wrap gem-auction-section" aria-labelledby="gem-auction-heading">
        <div className="gem-auction-panel">
          <div>
            <span className="gem-auction-icon"><Gavel size={24} /></span>
            <h2 id="gem-auction-heading">{text('auction', 'Industrial e-auctions')}</h2>
            <p>{section('auction')?.description || 'Browse auction catalogues, find upcoming events, or request an auction for your assets.'}</p>
          </div>
          <div className="gem-auction-actions">
            <Link className="gem-button gem-button--orange" to="/auctions">Explore auctions <ArrowRight size={17} /></Link>
            <Link className="gem-button gem-button--outline-light" to="/sell-through-global">Request an auction</Link>
          </div>
        </div>
      </section>),
  };
  const isSector = (item?: CmsSection) => item?.id === 'machinery' || item?.id === 'scrap';
  return <div className="gem-home">
    <nav className="gem-wrap easy-actions" aria-label="Marketplace actions">
      {primaryActions.map(({ label, href, Icon }) => <Link key={href} to={href}><Icon aria-hidden="true" size={21} />{label}</Link>)}
    </nav>
    {!enabled('hero') && <h1 className="sr-only">Global E-Marketplace</h1>}
    {sections.map((item, index) => {
      if (isSector(item)) {
        if (isSector(sections[index - 1])) return null;
        const pair = isSector(sections[index + 1]) ? [item, sections[index + 1]] : [item];
        return <section key={item.id} className="gem-wrap gem-section gem-sector-showcase" aria-label="Shop industrial stock">
          <div className="gem-section-head gem-reveal"><h2>Shop industrial stock</h2></div>
          <div className="gem-sector-showcase-grid">{pair.map((sector) => <SectorCard key={sector.id} section={sector} inventory={activeListings} />)}</div>
        </section>;
      }
      if (['promotion', 'announcement', 'business'].includes(item.id)) return <PromoSection key={item.id} section={item} />;
      return <Fragment key={item.id}>{blocks[item.id]}</Fragment>;
    })}
  </div>;
}

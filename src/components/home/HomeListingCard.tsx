import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Bookmark, Building2, MapPin, MessageSquare, Package } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import type { MarketplaceListing } from '../../types';
import { formatINR } from '../../utils/formatters';

function ListingPhoto({ source }: { source: string }) {
  const original = (source.startsWith('/') && !source.startsWith('//')) || /^https?:\/\//i.test(source) ? source : '';
  const optimized = original.replace(/^\/src\/assets\/images\/(.+)\.jpg$/, '/home/$1.webp');
  const [current, setCurrent] = useState(optimized);

  if (!current) return <Package size={30} aria-hidden="true" />;
  return <img src={current} alt="" loading="lazy" decoding="async"
    onError={() => setCurrent(current === original ? '' : original)} />;
}

export function HomeListingCard({ listing }: { listing: MarketplaceListing }) {
  const { isWatched, toggleWatchlist } = useMarketplace();
  const saved = isWatched(listing.id);
  const specification = listing.specifications?.find((item) => item.label?.trim() && item.value?.trim());
  const link = `/listing/${encodeURIComponent(listing.id)}`;
  const location = [listing.city, listing.state].filter(Boolean).join(', ') || listing.location;
  const photo = listing.images?.[0] || '';
  return (
    <article className="gem-listing-card">
      <div className="gem-product-media">
        <Link to={link} className="gem-listing-image" tabIndex={-1} aria-hidden="true">
          <ListingPhoto key={photo} source={photo} />
          {listing.condition && <span>{listing.condition}</span>}
        </Link>
        <button type="button" className="gem-product-save" aria-pressed={saved}
          aria-label={`Save ${listing.title}`} title={saved ? 'Remove from saved' : 'Save listing'}
          onClick={() => toggleWatchlist(listing.id)}>
          <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="gem-listing-body">
        <p className="gem-listing-category">{listing.categoryName}</p>
        <h3><Link to={link}>{listing.title}</Link></h3>
        {specification && <p className="gem-product-spec"><strong>{specification.label}</strong> {specification.value}</p>}
        <p className="gem-listing-price">{Number.isFinite(listing.price) && listing.price > 0
          ? <>{formatINR(listing.price)} {listing.priceUnit && <small>{listing.priceUnit.startsWith('/') ? listing.priceUnit : `/ ${listing.priceUnit}`}</small>}</>
          : 'Price on request'}</p>
        <div className="gem-listing-meta">
          {location && <span><MapPin size={15} />{location}</span>}
          {listing.quantity > 0 && <span><Package size={15} />{listing.quantity.toLocaleString('en-IN')} {listing.unit}</span>}
        </div>
        <div className="gem-listing-seller">
          <Building2 size={16} aria-hidden="true" />
          <Link to={`/seller/${encodeURIComponent(listing.sellerId)}`} title={listing.sellerCompany}>{listing.sellerCompany}</Link>
          {listing.sellerVerified && <BadgeCheck size={17} className="gem-verified-icon" role="img" aria-label="Verified seller" />}
        </div>
        <div className="gem-product-actions">
          <Link className="gem-button gem-button--enquiry" to={`${link}#inquiry`}
          aria-label={`Send enquiry about ${listing.title}`}><MessageSquare size={16} /> Send enquiry</Link>
          <Link className="gem-text-link gem-card-quote" to={`${link}#quotation`}
          aria-label={`Request a quote for ${listing.title}`}>Request a quote</Link>
        </div>
      </div>
    </article>
  );
}

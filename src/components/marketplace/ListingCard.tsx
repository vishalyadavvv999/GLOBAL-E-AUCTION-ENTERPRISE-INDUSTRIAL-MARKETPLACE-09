import { isReadOnlyDemo } from '../../demo/readOnly';
import { useMarketLanguage } from '../../usability/language';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Check,
  MapPin,
  MessageSquare,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { MarketplaceListing } from '../../types';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatINR } from '../../utils/formatters';
import { AssetVisual } from '../common/AssetVisual';

interface ListingCardProps {
  listing: MarketplaceListing;
  eagerImage?: boolean;
}

export const ListingCard: React.FC<ListingCardProps> = ({ listing, eagerImage = false }) => {
  const { isWatched, toggleWatchlist, isCompared, toggleCompare, monetizationSettings } =
    useMarketplace();
  const watched = isWatched(listing.id);
  const { t } = useMarketLanguage();
  const compared = isCompared(listing.id);
  const nowMs = Date.now();
  const isBoosted = Boolean(listing.boostedUntil && new Date(listing.boostedUntil).getTime() > nowMs);
  const isSponsored =
    Boolean(listing.isSponsored) &&
    (!listing.sponsoredUntil || new Date(listing.sponsoredUntil).getTime() > nowMs);
  const isFeatured =
    Boolean(listing.featured) &&
    (!listing.featuredUntil || new Date(listing.featuredUntil).getTime() > nowMs);
  const promoBadge = monetizationSettings.freeLaunchPhase
    ? null
    : isSponsored
    ? 'Sponsored'
    : isBoosted
    ? 'Boosted Top'
    : isFeatured
    ? 'Featured'
    : null;

  const hasNumericPrice = typeof listing.price === 'number' && listing.price > 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-[#E5EAF0] bg-white transition-all duration-200 motion-safe:hover:-translate-y-0.5 hover:border-[#2457C5]/45 hover:shadow-[0_12px_28px_-14px_rgba(16,36,58,0.16)]">
      {/* 4:3 Uniform Industrial Photo Frame */}
      <Link
        to={`/listing/${listing.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-[#E5EAF0] bg-[#F5F7FA]"
      >
        <AssetVisual
          imageUrl={listing.images[0]}
          loading={eagerImage ? 'eager' : 'lazy'}
          title={listing.title}
          motif={listing.visualMotif}
          auctionCode={listing.listingCode}
          hsnCode={listing.hsnCode}
          className="h-full w-full transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
        />
        {promoBadge && (
          <span
            className={`absolute left-3 top-3 inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold text-white ${
              isSponsored ? 'bg-[#2457C5]' : 'bg-[#10243A]'
            }`}
          >
            {promoBadge}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {/* Category & Utility Buttons */}
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold text-[#2457C5]">
            {listing.categoryName}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompare(listing.id)}
              aria-label={compared ? 'Remove from compare' : 'Add to compare'}
              aria-pressed={compared}
              className={`inline-flex h-7 w-7 items-center justify-center rounded border transition-colors ${
                compared
                  ? 'border-[#2457C5] bg-[#2457C5]/10 text-[#2457C5]'
                  : 'border-[#E5EAF0] text-[#667085] hover:border-[#2457C5]/40 hover:bg-[#F5F7FA] hover:text-[#172B43]'
              }`}
              title={compared ? 'Remove from Compare' : 'Compare'}
            >
              {compared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => toggleWatchlist(listing.id)}
              aria-label={watched ? 'Remove from saved' : 'Save listing'}
              className={`inline-flex h-7 w-7 items-center justify-center rounded border transition-colors ${
                watched
                  ? 'border-[#2457C5] bg-[#2457C5]/10 text-[#2457C5]'
                  : 'border-[#E5EAF0] text-[#667085] hover:border-[#2457C5]/40 hover:bg-[#F5F7FA] hover:text-[#172B43]'
              }`}
              title={watched ? 'Saved' : 'Save Ad'}
            >
              <Bookmark className={`h-3.5 w-3.5 ${watched ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Product Title */}
        <Link to={`/listing/${listing.id}`} className="mt-2 block">
          <h3 className="font-display text-[15px] font-bold leading-snug text-[#172B43] transition-colors group-hover:text-[#2457C5] line-clamp-2">
            {listing.title}
          </h3>
        </Link>

        {/* Price Baseline */}
        <div className="mt-2.5 flex items-baseline justify-between gap-2 border-b border-[#E5EAF0] pb-2.5">
          <p className="font-mono text-[17px] font-bold leading-tight text-[#10243A] tabular-nums">
            {hasNumericPrice ? formatINR(listing.price) : 'Price on Request'}
          </p>
          <p className="truncate text-[11px] font-medium text-[#667085]">
            {hasNumericPrice ? (
              <>
                {listing.priceUnit} ·{' '}
                <span className={listing.negotiable ? 'text-[#2457C5]' : 'text-[#172B43]'}>
                  {listing.negotiable ? 'Negotiable' : 'Fixed'}
                </span>
              </>
            ) : (
              <span>Direct Quote</span>
            )}
          </p>
        </div>

        {/* Clean Specification Metadata */}
        <dl className="mt-2.5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#667085]">Quantity</dt>
            <dd className="font-mono font-semibold text-[#172B43] tabular-nums">
              {listing.quantity} {listing.unit}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#667085]">Condition</dt>
            <dd className="truncate font-medium text-[#172B43]">{listing.condition}</dd>
          </div>
          <div className="flex items-center gap-1.5 pt-0.5 text-[#667085]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#667085]" />
            <span className="truncate">
              {listing.city}, {listing.state}
            </span>
          </div>
          <div className="pt-0.5">
            <Link
              to={`/seller/${listing.sellerId}`}
              className="inline-flex max-w-full items-center gap-1.5 font-semibold text-[#172B43] hover:text-[#2457C5]"
            >
              {listing.sellerVerified && (
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                  aria-label="Verified Supplier"
                />
              )}
              <span className="truncate">{listing.sellerCompany}</span>
            </Link>
          </div>
        </dl>

        {/* Card Footer: Separate View Details & Send Enquiry CTAs */}
        <div className="mt-auto grid grid-cols-2 gap-2 border-t border-[#E5EAF0] pt-3 mt-4">
          <Link
            to={`/listing/${listing.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-[#E5EAF0] bg-white px-2.5 text-sm font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5] text-center"
          >
            {t('View details', 'विवरण देखें')}
          </Link>
          {isReadOnlyDemo ? <span className="self-center text-center text-xs text-slate-600">Enquiries unavailable</span> : <Link
            to={`/listing/${listing.id}#inquiry`}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-[#2457C5] px-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D48A8] text-center"
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            <span>{t('Ask seller', 'विक्रेता से पूछें')}</span>
          </Link>}
        </div>
      </div>
    </article>
  );
};

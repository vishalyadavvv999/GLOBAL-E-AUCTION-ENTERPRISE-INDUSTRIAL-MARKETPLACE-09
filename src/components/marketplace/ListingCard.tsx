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
}

export const ListingCard: React.FC<ListingCardProps> = ({ listing }) => {
  const { isWatched, toggleWatchlist, isCompared, toggleCompare, monetizationSettings } =
    useMarketplace();
  const watched = isWatched(listing.id);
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

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E5EAF0] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2457C5]/40 hover:shadow-[0_14px_30px_-14px_rgba(16,36,58,0.16)]">
      {/* 4:3 Uniform Photo Frame */}
      <Link
        to={`/listing/${listing.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-[#E5EAF0] bg-[#F5F7FA]"
      >
        <AssetVisual
          imageUrl={listing.images[0]}
          title={listing.title}
          motif={listing.visualMotif}
          auctionCode={listing.listingCode}
          hsnCode={listing.hsnCode}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {promoBadge && (
          <span
            className={`absolute left-3 top-3 inline-flex items-center rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs ${
              isSponsored ? 'bg-[#2457C5]/95' : 'bg-[#10243A]/92'
            }`}
          >
            {promoBadge}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {/* Price & Utility Icons */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[19px] font-bold leading-tight text-[#172B43] tabular-nums">
              {formatINR(listing.price)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#667085]">
              {listing.priceUnit} ·{' '}
              <span className={listing.negotiable ? 'text-[#2457C5]' : 'text-[#172B43]'}>
                {listing.negotiable ? 'Negotiable' : 'Fixed Price'}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompare(listing.id)}
              aria-label={compared ? 'Remove from compare' : 'Add to compare'}
              aria-pressed={compared}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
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
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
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
        <Link to={`/listing/${listing.id}`} className="mt-2.5 block">
          <h3 className="font-display text-[14.5px] font-bold leading-snug text-[#172B43] transition-colors group-hover:text-[#2457C5] line-clamp-2">
            {listing.title}
          </h3>
        </Link>

        {/* Category & Quantity */}
        <div className="mt-2.5 flex items-center justify-between text-xs text-[#667085]">
          <span className="truncate font-semibold text-[#10243A]">{listing.categoryName}</span>
          <span className="shrink-0 font-mono font-medium tabular-nums">
            {listing.quantity} {listing.unit}
          </span>
        </div>

        {/* Location + Seller (Verified icon strictly when sellerVerified === true) */}
        <div className="mt-2 space-y-1.5 text-xs text-[#667085]">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#667085]" />
            <span className="truncate">
              {listing.city}, {listing.state}
            </span>
          </div>
          <Link
            to={`/seller/${listing.sellerId}`}
            className="flex items-center gap-1.5 font-semibold text-[#172B43] hover:text-[#2457C5]"
          >
            {listing.sellerVerified && (
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                aria-label="Verified Seller"
              />
            )}
            <span className="truncate">{listing.sellerCompany}</span>
          </Link>
        </div>

        {/* Card Footer: Separate View Details & Contact Seller CTAs */}
        <div className="mt-auto grid grid-cols-2 gap-2 border-t border-[#E5EAF0] pt-3.5 mt-4">
          <Link
            to={`/listing/${listing.id}`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
          >
            View Details
          </Link>
          <Link
            to={`/listing/${listing.id}#inquiry`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#2457C5] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8] whitespace-nowrap"
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            <span>Contact Seller</span>
          </Link>
        </div>
      </div>
    </article>
  );
};

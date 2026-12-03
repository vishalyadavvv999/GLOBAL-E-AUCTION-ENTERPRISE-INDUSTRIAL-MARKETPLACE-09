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
  const { isWatched, toggleWatchlist, isCompared, toggleCompare } = useMarketplace();
  const watched = isWatched(listing.id);
  const compared = isCompared(listing.id);

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      {/* 4:3 Photo Frame */}
      <Link to={`/listing/${listing.id}`} className="relative block aspect-[4/3] w-full overflow-hidden">
        <AssetVisual
          imageUrl={listing.images[0]}
          title={listing.title}
          motif={listing.visualMotif}
          auctionCode={listing.listingCode}
          hsnCode={listing.hsnCode}
          className="h-full w-full"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          {listing.featured && (
            <span className="rounded bg-[#0F172A]/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              Featured
            </span>
          )}
          <span className="rounded bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-sm">
            Free Direct Trade
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-lg font-bold text-[#0F172A] tabular-nums">
              {formatINR(listing.price)}
            </p>
            <p className="text-[11px] text-slate-500">
              {listing.priceUnit} {listing.negotiable ? '· Negotiable' : '· Fixed'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompare(listing.id)}
              aria-label={compared ? 'Remove from compare' : 'Add to compare'}
              aria-pressed={compared}
              className={`inline-flex h-8 items-center gap-1 rounded border px-2 text-[11px] font-medium transition-colors ${
                compared
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {compared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
              <span>{compared ? 'Added' : 'Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWatchlist(listing.id)}
              aria-label={watched ? 'Remove from saved' : 'Save listing'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded border transition-colors ${
                watched
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${watched ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <Link to={`/listing/${listing.id}`} className="mt-2.5 block">
          <h3 className="font-display text-sm font-semibold leading-snug text-[#0F172A] transition-colors group-hover:text-[#2563EB] line-clamp-2">
            {listing.title}
          </h3>
        </Link>

        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-700">{listing.categoryName}</span>
          <span className="font-mono tabular-nums">
            {listing.quantity} {listing.unit}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">
            {listing.city}, {listing.state}
          </span>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 mt-3 flex items-center justify-between gap-2 text-xs">
          <Link
            to={`/seller/${listing.sellerId}`}
            className="flex min-w-0 items-center gap-1 font-medium text-slate-700 hover:text-[#2563EB]"
          >
            {listing.sellerVerified && (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            )}
            <span className="truncate">{listing.sellerCompany}</span>
          </Link>
          <Link
            to={`/listing/${listing.id}`}
            className="inline-flex shrink-0 items-center gap-1 rounded bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#2563EB]"
          >
            <MessageSquare className="h-3 w-3" />
            <span>View / Contact</span>
          </Link>
        </div>
      </div>
    </article>
  );
};

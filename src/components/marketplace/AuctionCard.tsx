import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, MapPin, ArrowUpRight, Scale } from 'lucide-react';
import { AuctionLot } from '../../types';
import { formatINR } from '../../utils/formatters';
import { AssetVisual } from '../common/AssetVisual';
import { CountdownTimer } from '../common/CountdownTimer';
import { useMarketplace } from '../../context/MarketplaceContext';

interface AuctionCardProps {
  lot: AuctionLot;
}

export const AuctionCard: React.FC<AuctionCardProps> = ({ lot }) => {
  const { isWatched, toggleWatchlist, isCompared, toggleCompare } = useMarketplace();
  const watched = isWatched(lot.id);
  const compared = isCompared(lot.id);

  const statusLabel =
    lot.status === 'live'
      ? 'Live Bidding'
      : lot.status === 'upcoming'
      ? 'Upcoming'
      : lot.status === 'pending_approval'
      ? 'Pending Review'
      : 'Closed';

  const statusStyle =
    lot.status === 'live'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : lot.status === 'upcoming'
      ? 'border-blue-200 bg-blue-50 text-blue-800'
      : 'border-slate-200 bg-slate-100 text-slate-700';

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* 4:3 Uniform Visual Frame */}
      <Link to={`/auction/${lot.id}`} className="relative block aspect-[4/3] w-full overflow-hidden">
        <AssetVisual
          imageUrl={lot.imageUrl}
          title={lot.title}
          motif={lot.visualMotif}
          auctionCode={lot.auctionCode}
          hsnCode={lot.hsnCode}
          className="h-full w-full"
        />
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Single clean unboxed metadata line + rectangular status indicator */}
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-slate-500">
            {lot.categoryName} · {lot.auctionCode}
          </span>
          <span
            className={`shrink-0 rounded-sm border px-2 py-0.5 text-[11px] font-medium ${statusStyle}`}
          >
            {statusLabel}
          </span>
        </div>

        <Link
          to={`/auction/${lot.id}`}
          className="mt-2.5 block font-display text-base font-semibold leading-snug text-[#0F172A] transition-colors group-hover:text-[#2563EB] line-clamp-2"
        >
          {lot.title}
        </Link>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{lot.location}</span>
        </div>

        {/* Pricing & Quantity Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {lot.totalBids > 0 ? 'Current Bid' : 'Reserve Price'}
            </p>
            <p className="mt-0.5 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
              {formatINR(lot.currentBid)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium text-slate-500">Quantity / Bids</p>
            <p className="mt-0.5 font-mono text-sm font-medium text-slate-700 tabular-nums">
              {lot.quantity} {lot.unit} · {lot.totalBids} bids
            </p>
          </div>
        </div>

        {/* Card Footer: Countdown & Actions */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-4 mt-4">
          <CountdownTimer
            targetDate={lot.status === 'upcoming' ? lot.startDate : lot.closingDate}
            status={lot.status}
            variant="compact"
          />

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompare(lot.id)}
              aria-label={compared ? 'Remove from comparison' : 'Add to comparison'}
              aria-pressed={compared}
              className={`inline-flex h-9 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                compared
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              {compared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
              <span>{compared ? 'Added' : 'Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWatchlist(lot.id)}
              aria-label={watched ? 'Remove from watchlist' : 'Add to watchlist'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors ${
                watched
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${watched ? 'fill-current' : ''}`} />
            </button>

            <Link
              to={`/auction/${lot.id}`}
              className="inline-flex h-9 items-center gap-1 rounded-md bg-[#0F172A] px-3 text-xs font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

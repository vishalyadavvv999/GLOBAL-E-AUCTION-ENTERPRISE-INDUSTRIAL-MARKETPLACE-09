import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownUp, CheckCircle2, Clock, Gavel, History, X } from 'lucide-react';
import { AuctionLot } from '../../types';
import { formatDateTime, formatINR } from '../../utils/formatters';

interface BidHistoryModalProps {
  lot: AuctionLot;
  isOpen: boolean;
  onClose: () => void;
}

export const BidHistoryModal: React.FC<BidHistoryModalProps> = ({
  lot,
  isOpen,
  onClose,
}) => {
  const [sortOrder, setSortOrder] = useState<'chronological' | 'newest'>('chronological');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const orderedBids = useMemo(() => {
    const asc = [...lot.bidHistory].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const enriched = asc.map((bid, index) => {
      const priorAmount = index === 0 ? lot.startingPrice : asc[index - 1].amount;
      const incrementDelta = bid.amount - priorAmount;
      return {
        ...bid,
        sequence: index + 1,
        incrementDelta,
        isHighest: index === asc.length - 1,
      };
    });

    return sortOrder === 'chronological' ? enriched : [...enriched].reverse();
  }, [lot.bidHistory, lot.startingPrice, sortOrder]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bid-history-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#0F172A] px-6 py-4 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-blue-300">
              <History className="h-3.5 w-3.5 shrink-0" />
              <span>{lot.auctionCode}</span>
              <span>·</span>
              <span>{lot.categoryName}</span>
            </div>
            <h2
              id="bid-history-modal-title"
              className="mt-1 truncate font-display text-lg font-bold text-white"
            >
              Bid History &amp; Audit Trail
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-300">{lot.title}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close bid history modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700 text-slate-300 transition-colors hover:bg-[#1E293B] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-[#F8FAFC] px-6 py-3.5 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Starting Reserve Price</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-700 tabular-nums">
              {formatINR(lot.startingPrice)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Current Highest Bid (H1)</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#2563EB] tabular-nums">
              {formatINR(lot.currentBid)}
            </p>
          </div>
          <div className="flex items-center justify-between sm:block">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Recorded Bids</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                {lot.bidHistory.length} entries
              </p>
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Showing {orderedBids.length} recorded{' '}
              {orderedBids.length === 1 ? 'bid' : 'bids'} with exact timestamps
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === 'chronological' ? 'newest' : 'chronological'))
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>
              {sortOrder === 'chronological'
                ? 'Order: Chronological (Oldest → Latest)'
                : 'Order: Latest → Oldest'}
            </span>
          </button>
        </div>

        {/* Scrollable Bid History Table */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {orderedBids.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Gavel className="h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-[#0F172A]">
                No Bids Placed Yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Opening reserve price is set at {formatINR(lot.startingPrice)}. Place the first demo bid to start the bidding log.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2.5 pr-3 font-medium">Seq</th>
                    <th className="pb-2.5 pr-3 font-medium">Bidder Code &amp; Entity</th>
                    <th className="pb-2.5 pr-3 font-medium">Timestamp</th>
                    <th className="pb-2.5 pr-3 text-right font-medium">Increment</th>
                    <th className="pb-2.5 text-right font-medium">Bid Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orderedBids.map((b) => (
                    <tr
                      key={b.id}
                      className={b.isHighest ? 'bg-blue-50/50' : 'hover:bg-slate-50'}
                    >
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-slate-500 tabular-nums">
                        #{b.sequence}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#0F172A]">
                            {b.bidderCode}
                          </span>
                          {b.isHighest && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-blue-300 bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-900">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>H1 Highest</span>
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{b.bidderCompany}</p>
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateTime(b.timestamp)}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono text-xs font-medium text-emerald-700 tabular-nums whitespace-nowrap">
                        {b.incrementDelta >= 0
                          ? `+${formatINR(b.incrementDelta)}`
                          : formatINR(b.incrementDelta)}
                      </td>
                      <td className="py-3 text-right font-mono text-sm font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatINR(b.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-[#F8FAFC] px-6 py-3.5">
          <p className="text-[11px] text-slate-500">
            {lot.isSampleData
              ? 'Sample demonstration bid log · Timestamps and bidder codes reflect simulated session entries.'
              : 'Verified bid audit trail recorded on Global E-Auction.'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

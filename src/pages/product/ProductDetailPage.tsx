import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Gavel,
  History,
  MapPin,
  Scale,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useAuth } from '../../context/AuthContext';
import { AssetVisual } from '../../components/common/AssetVisual';
import { CountdownTimer } from '../../components/common/CountdownTimer';
import { DemoBanner } from '../../components/common/DemoBanner';
import { AdminContactCard } from '../../components/common/AdminContactCard';
import { BidHistoryChart } from '../../components/product/BidHistoryChart';
import { BidHistoryModal } from '../../components/product/BidHistoryModal';
import {
  downloadTextFile,
  formatDateTime,
  formatINR,
  generateAuctionCatalogueText,
} from '../../utils/formatters';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const {
    auctions,
    isWatched,
    toggleWatchlist,
    isCompared,
    toggleCompare,
    isRegisteredForAuction,
    registerForAuction,
    placeBid,
  } = useMarketplace();

  const lot = auctions.find((a) => a.id === id || a.auctionCode === id);

  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState(0);
  const [bidAmountInput, setBidAmountInput] = useState<string>('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [activeInfoTab, setActiveInfoTab] = useState<'specs' | 'history' | 'terms'>('specs');
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  if (!lot) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Official Auction Lot Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested auction lot may have been removed or closed.
        </p>
        <Link
          to="/auctions"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Official E-Auctions</span>
        </Link>
      </div>
    );
  }

  const watched = isWatched(lot.id);
  const compared = isCompared(lot.id);
  const registered = isRegisteredForAuction(lot.id);
  const nextMinBid = lot.currentBid + lot.minIncrement;
  const effectiveBidInput = bidAmountInput || String(nextMinBid);

  const images =
    lot.gallery && lot.gallery.length > 0 ? lot.gallery : lot.imageUrl ? [lot.imageUrl] : [];

  const handleRegisterEmd = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/auction/${lot.id}` } });
      return;
    }
    setSubmittingAction(true);
    const res = await registerForAuction(lot.id);
    setSubmittingAction(false);
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
  };

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/auction/${lot.id}` } });
      return;
    }
    const numeric = Number(effectiveBidInput);
    if (Number.isNaN(numeric) || numeric <= 0) {
      setFeedback({ type: 'error', text: 'Enter a valid numeric bid amount in INR.' });
      return;
    }
    setSubmittingAction(true);
    const res = await placeBid(lot.id, numeric);
    setSubmittingAction(false);
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setBidAmountInput(String(numeric + lot.minIncrement));
    }
  };

  const handleDownloadSummary = () => {
    const content = generateAuctionCatalogueText(lot);
    downloadTextFile(`${lot.auctionCode}-summary.txt`, content);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Link to="/auctions" className="hover:text-[#0F172A]">
              Official E-Auctions
            </Link>
            <span>/</span>
            <Link
              to={`/marketplace?category=${lot.categorySlug}`}
              className="hover:text-[#0F172A]"
            >
              {lot.categoryName}
            </Link>
            <span>/</span>
            <span className="font-mono font-semibold text-[#0F172A]">
              {lot.auctionCode}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lot.catalogueFileUrl && (
              <a
                href={lot.catalogueFileUrl}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Original Catalogue ({lot.catalogueFileName || 'File'})</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Lot Spec Sheet</span>
            </button>
          </div>
        </div>

        <DemoBanner className="mb-6 rounded-md" />

        {/* Main 2-Column PDP Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-8 lg:col-span-7">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="aspect-[16/10] w-full">
                <AssetVisual
                  imageUrl={images[selectedGalleryIdx]}
                  title={lot.title}
                  motif={lot.visualMotif}
                  auctionCode={lot.auctionCode}
                  hsnCode={lot.hsnCode}
                  className="h-full w-full"
                />
              </div>

              {images.length > 1 && (
                <div className="flex gap-3 border-t border-slate-200 bg-slate-50 p-3">
                  {images.map((img, idx) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setSelectedGalleryIdx(idx)}
                      className={`h-16 w-24 overflow-hidden rounded border-2 transition-colors ${
                        idx === selectedGalleryIdx
                          ? 'border-[#2563EB]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${lot.title} view ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Material &amp; Asset Description
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {lot.description}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Plant / Yard Location
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">{lot.location}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Inspection Schedule
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {lot.inspectionDetails}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <BidHistoryChart lot={lot} />

            {/* Tabbed Specs, Bid History, Terms */}
            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="flex border-b border-slate-200 px-6">
                {[
                  { id: 'specs', label: 'Technical Specifications' },
                  { id: 'history', label: `Bid History (${lot.bidHistory.length})` },
                  { id: 'terms', label: 'EMD & STC Terms' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveInfoTab(tab.id as typeof activeInfoTab)}
                    className={`border-b-2 px-4 py-4 text-sm font-medium transition-colors whitespace-nowrap ${
                      activeInfoTab === tab.id
                        ? 'border-[#2563EB] text-[#0F172A]'
                        : 'border-transparent text-slate-500 hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6">
                {activeInfoTab === 'specs' && (
                  <dl className="divide-y divide-slate-100">
                    {lot.lotNumber && (
                      <div className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-3">
                        <dt className="text-xs font-medium text-slate-500">Lot Number</dt>
                        <dd className="font-mono text-sm font-semibold text-[#0F172A] sm:col-span-2">
                          {lot.lotNumber}
                        </dd>
                      </div>
                    )}
                    {lot.specifications.map((spec) => (
                      <div
                        key={spec.label}
                        className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-3"
                      >
                        <dt className="text-xs font-medium text-slate-500">
                          {spec.label}
                        </dt>
                        <dd className="text-sm font-medium text-[#0F172A] sm:col-span-2">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                    <div className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-3">
                      <dt className="text-xs font-medium text-slate-500">HSN Code</dt>
                      <dd className="font-mono text-sm font-medium text-[#0F172A] sm:col-span-2">
                        {lot.hsnCode}
                      </dd>
                    </div>
                  </dl>
                )}

                {activeInfoTab === 'history' && (
                  <div>
                    {lot.bidHistory.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        No bids recorded yet for this official auction lot.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-xs text-slate-500">
                              <th className="pb-2 font-medium">Bidder Code</th>
                              <th className="pb-2 font-medium">Company</th>
                              <th className="pb-2 font-medium">Timestamp</th>
                              <th className="pb-2 text-right font-medium">Bid Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {lot.bidHistory.map((b, i) => (
                              <tr key={b.id} className={i === 0 ? 'bg-blue-50/40' : ''}>
                                <td className="py-3 font-mono text-xs font-semibold text-[#0F172A]">
                                  {b.bidderCode}
                                  {i === 0 && (
                                    <span className="ml-2 font-sans text-[11px] font-semibold text-[#2563EB]">
                                      H1
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 text-xs text-slate-700">
                                  {b.bidderCompany}
                                </td>
                                <td className="py-3 font-mono text-xs text-slate-500 tabular-nums">
                                  {formatDateTime(b.timestamp)}
                                </td>
                                <td className="py-3 text-right font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                                  {formatINR(b.amount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeInfoTab === 'terms' && (
                  <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-slate-700">
                    {lot.terms.map((term, idx) => (
                      <li key={idx}>{term}</li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-[#2563EB]">
                    {lot.auctionCode} · {lot.categoryName}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCompare(lot.id)}
                      aria-pressed={compared}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        compared
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {compared ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Scale className="h-3.5 w-3.5" />
                      )}
                      <span>{compared ? 'Comparing' : 'Compare'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleWatchlist(lot.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        watched
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${watched ? 'fill-current' : ''}`} />
                      <span>{watched ? 'Watched' : 'Watchlist'}</span>
                    </button>
                  </div>
                </div>

                <h1 className="mt-2.5 font-display text-xl font-bold leading-snug text-[#0F172A] sm:text-2xl">
                  {lot.title}
                </h1>

                <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                  <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="font-medium text-[#0F172A]">{lot.sellerName}</span>
                  {lot.sellerVerified && (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Official Mandate</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
                <CountdownTimer
                  targetDate={lot.status === 'upcoming' ? lot.startDate : lot.closingDate}
                  status={lot.status}
                  variant="detailed"
                  label={lot.status === 'upcoming' ? 'Bidding Opens In' : 'Time Remaining'}
                />
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-xs">
                  <div>
                    <span className="text-slate-500">Start Date</span>
                    <p className="mt-0.5 font-mono font-medium text-[#0F172A] tabular-nums">
                      {formatDateTime(lot.startDate)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Closing Date</span>
                    <p className="mt-0.5 font-mono font-medium text-[#0F172A] tabular-nums">
                      {formatDateTime(lot.closingDate)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-y border-slate-200 py-4">
                <div>
                  <p className="text-xs text-slate-500">Starting Reserve Price</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-700 tabular-nums">
                    {lot.startingPrice > 0 ? formatINR(lot.startingPrice) : 'Per Catalogue'}
                  </p>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">Current Highest Bid</p>
                    <button
                      type="button"
                      onClick={() => setHistoryModalOpen(true)}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] transition-colors hover:border-[#2563EB] hover:bg-blue-50 whitespace-nowrap"
                    >
                      <History className="h-3 w-3" />
                      <span>View History</span>
                    </button>
                  </div>
                  <p className="mt-0.5 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                    {lot.currentBid > 0 ? formatINR(lot.currentBid) : 'Open Reserve'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Minimum Increment</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#0F172A] tabular-nums">
                    {formatINR(lot.minIncrement)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pre-Bid EMD</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#2563EB] tabular-nums">
                    {formatINR(lot.preBidEmd)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-xs">
                <div className="rounded bg-slate-50 p-2.5">
                  <span className="text-slate-500">Quantity</span>
                  <p className="mt-0.5 font-mono font-semibold text-[#0F172A] tabular-nums">
                    {lot.quantity} {lot.unit}
                  </p>
                </div>
                <div className="rounded bg-slate-50 p-2.5">
                  <span className="text-slate-500">GST</span>
                  <p className="mt-0.5 font-mono font-semibold text-[#0F172A] tabular-nums">
                    {lot.gstPercent}%
                  </p>
                </div>
                <div className="rounded bg-slate-50 p-2.5">
                  <span className="text-slate-500">TCS</span>
                  <p className="mt-0.5 font-mono font-semibold text-[#0F172A] tabular-nums">
                    {lot.tcsPercent}%
                  </p>
                </div>
                <div className="rounded bg-slate-50 p-2.5">
                  <span className="text-slate-500">HSN</span>
                  <p className="mt-0.5 truncate font-mono font-semibold text-[#0F172A]">
                    {lot.hsnCode}
                  </p>
                </div>
              </div>

              {feedback && (
                <div
                  className={`flex items-start gap-2 rounded-md border p-3 text-xs ${
                    feedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-red-200 bg-red-50 text-red-900'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="space-y-3">
                {!registered ? (
                  <button
                    type="button"
                    onClick={handleRegisterEmd}
                    disabled={lot.status === 'completed' || submittingAction}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    <FileText className="h-4 w-4" />
                    <span>
                      Register for Official Auction (EMD {formatINR(lot.preBidEmd)})
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      <span>Auction Registration Logged</span>
                    </span>
                    <span className="font-mono text-[11px]">{user?.companyName}</span>
                  </div>
                )}

                {lot.status === 'live' && (
                  <form onSubmit={handlePlaceBid} className="space-y-2.5 pt-1">
                    <label
                      htmlFor="bid-input"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Enter Bid Amount (Min {formatINR(nextMinBid)})
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="bid-input"
                        type="number"
                        min={nextMinBid}
                        step={lot.minIncrement}
                        value={effectiveBidInput}
                        onChange={(e) => setBidAmountInput(e.target.value)}
                        className="h-11 flex-1 rounded-md border border-slate-300 px-3 font-mono text-sm font-semibold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submittingAction}
                        className="inline-flex h-11 items-center gap-2 rounded-md bg-[#0F172A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap"
                      >
                        <Gavel className="h-4 w-4" />
                        <span>Submit Bid</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Module 1: Dynamic Admin Contact Information on Auction Detail Page */}
            <AdminContactCard
              variant="compact"
              sourcePage={`Auction Detail (${lot.auctionCode})`}
              defaultMaterial={lot.title}
              auctionCode={lot.auctionCode}
              heading="Official Auction & EMD Desk"
            />
          </div>
        </div>
      </div>

      <BidHistoryModal
        lot={lot}
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
      />
    </div>
  );
};

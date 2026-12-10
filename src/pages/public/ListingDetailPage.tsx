import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Flag,
  Gavel,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useAuth } from '../../context/AuthContext';
import { listingService } from '../../services/listingService';
import { AssetVisual } from '../../components/common/AssetVisual';
import {
  AdminContactCard,
  buildTelHref,
  buildWhatsAppHref,
} from '../../components/common/AdminContactCard';
import {
  CheckoutPaymentModal,
  CheckoutTarget,
} from '../../components/common/CheckoutPaymentModal';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { ListingOrder, MarketplaceListing } from '../../types';
import { formatDateTime, formatINR } from '../../utils/formatters';
import { isStaffRole, ROLE_LABELS } from '../../utils/rbac';

export const ListingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const {
    listings,
    isWatched,
    toggleWatchlist,
    isCompared,
    toggleCompare,
    sendInquiry,
    requestQuotation,
    createOrder,
    reportListing,
    monetizationSettings,
    trackRecentlyViewed,
  } = useMarketplace();

  const cached = listings.find((l) => l.id === id || l.listingCode === id);
  const [listing, setListing] = useState<MarketplaceListing | undefined>(cached);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [actionTab, setActionTab] = useState<'inquiry' | 'quotation' | 'order'>('inquiry');
  const [copiedNotice, setCopiedNotice] = useState('');

  // Industrial Buy Now / Negotiate / Bulk Order State
  const [orderMode, setOrderMode] = useState<'buy_now' | 'negotiated' | 'bulk_order'>('buy_now');
  const [orderQty, setOrderQty] = useState<number>(1);
  const [orderOfferPrice, setOrderOfferPrice] = useState<string>('');
  const [deliveryAddress, setDeliveryAddress] = useState(
    user ? `${user.companyName}, ${user.city}, ${user.state}` : ''
  );
  const [orderNote, setOrderNote] = useState('');
  const [inspectionWanted, setInspectionWanted] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<ListingOrder | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);

  // Direct Buyer-to-Seller Inquiry Form
  const [buyerName, setBuyerName] = useState(user?.name || '');
  const [buyerCompany, setBuyerCompany] = useState(user?.companyName || '');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || '');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [quantityRequired, setQuantityRequired] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [quoteSentCode, setQuoteSentCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Fraud / Spam Reporting Modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Fake / Fraudulent Listing');
  const [reportDetails, setReportDetails] = useState('');
  const [reportName, setReportName] = useState(user?.name || '');
  const [reportEmail, setReportEmail] = useState(user?.email || '');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const location = useLocation();

  useEffect(() => {
    if (!id) return;
    trackRecentlyViewed(id);
    listingService
      .getById(id, true)
      .then((fresh) => {
        setListing(fresh);
        trackRecentlyViewed(fresh.id);
      })
      .catch(() => {
        if (cached) setListing(cached);
      });
  }, [id, trackRecentlyViewed]);

  useEffect(() => {
    if (location.hash === '#inquiry') {
      const el = document.getElementById('inquiry');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [location.hash, listing?.id]);

  if (!listing) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Product Listing Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This listing may have been marked sold or removed by the seller.
        </p>
        <Link
          to="/marketplace"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>
      </div>
    );
  }

  const watched = isWatched(listing.id);
  const compared = isCompared(listing.id);

  const handleSellerInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!buyerName.trim() || !buyerPhone.trim() || !buyerEmail.trim() || !message.trim()) {
      setErrorMsg('Please fill your name, phone, email, and message.');
      return;
    }

    setSending(true);
    try {
      await sendInquiry({
        listingId: listing.id,
        buyerName: buyerName.trim(),
        buyerCompany: buyerCompany.trim() || 'Direct Industrial Buyer',
        buyerPhone: buyerPhone.trim(),
        buyerEmail: buyerEmail.trim(),
        quantityRequired: quantityRequired.trim() || undefined,
        offerPrice: offerPrice ? Number(offerPrice) : undefined,
        message: message.trim(),
      });
      setSentOk(true);
      setMessage('');
    } catch (err) {
      setErrorMsg((err as { message?: string }).message || 'Unable to send inquiry.');
    } finally {
      setSending(false);
    }
  };

  const handleRequestQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!user) {
      setErrorMsg('Please sign in to submit a formal B2B quotation request.');
      return;
    }
    setSending(true);
    try {
      const created = await requestQuotation({
        listingId: listing.id,
        quantity: quantityRequired.trim() || `${listing.quantity} ${listing.unit}`,
        requestedPrice: offerPrice ? Number(offerPrice) : undefined,
        buyerNotes: message.trim(),
      });
      setQuoteSentCode(created.quoteCode);
      setMessage('');
    } catch (err) {
      setErrorMsg((err as { message?: string }).message || 'Unable to create quotation request.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!user) {
      setErrorMsg('Please sign in to initiate Buy Now, Negotiate Price, or Bulk Order workflows.');
      return;
    }
    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 5) {
      setErrorMsg('Please enter a valid plant/warehouse delivery address.');
      return;
    }
    setSending(true);
    try {
      const order = await createOrder({
        listingId: listing.id,
        orderType: orderMode,
        quantity: Math.max(1, orderQty || 1),
        offerUnitPriceINR:
          orderMode === 'buy_now'
            ? listing.price
            : Number(orderOfferPrice) > 0
            ? Number(orderOfferPrice)
            : listing.price,
        deliveryAddress: deliveryAddress.trim(),
        note: orderNote.trim(),
        inspectionRequested: inspectionWanted,
      });
      setCreatedOrder(order);
      if (orderMode === 'buy_now') {
        setCheckoutTarget({
          targetType: 'order',
          targetId: order.id,
          title: `Industrial Order ${order.orderCode} · ${listing.title}`,
        });
      }
    } catch (err) {
      setErrorMsg((err as { message?: string }).message || 'Unable to create industrial order.');
    } finally {
      setSending(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: listing.title, url: shareUrl });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedNotice('Listing link copied to clipboard.');
      setTimeout(() => setCopiedNotice(''), 2500);
    } catch {
      setCopiedNotice('Share URL ready in your browser bar.');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError('');
    if (!reportName.trim() || reportName.trim().length < 2) {
      setReportError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reportEmail.trim())) {
      setReportError('Please enter a valid email address.');
      return;
    }
    setReportSubmitting(true);
    try {
      await reportListing(listing.id, {
        reason: reportReason,
        details: reportDetails.trim(),
        reporterName: reportName.trim(),
        reporterEmail: reportEmail.trim(),
      });
      setReportSubmitted(true);
      setReportDetails('');
    } catch (err) {
      setReportError((err as { message?: string }).message || 'Unable to submit listing report.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const maskedPhone = listing.sellerPhone
    ? `${listing.sellerPhone.slice(0, 3)}••••${listing.sellerPhone.slice(-3)}`
    : 'Hidden by seller privacy';

  return (
    <div className="min-h-screen bg-[#F5F7FA] py-8">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#667085]">
            <Link to="/marketplace" className="hover:text-[#2457C5]">
              Buy &amp; Sell Marketplace
            </Link>
            <span>/</span>
            <Link
              to={`/marketplace?category=${listing.categorySlug}`}
              className="hover:text-[#2457C5]"
            >
              {listing.categoryName}
            </Link>
            <span>/</span>
            <span className="font-mono font-semibold text-[#172B43]">
              {listing.listingCode}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#667085]">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">{listing.views} views</span>
            </span>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
              100% Free Direct Inquiry
            </span>
          </div>
        </div>

        {(listing.moderationStatus === 'pending' || listing.moderationStatus === 'rejected') && (
          <div
            className={`mb-5 flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
              listing.moderationStatus === 'rejected'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-bold">
                  {listing.moderationStatus === 'rejected'
                    ? 'Listing Rejected by Admin Moderation'
                    : 'Pending Admin Approval — Visible Only to You & Admin'}
                </p>
                {listing.moderationNote && (
                  <p className="mt-0.5">Moderation Note: {listing.moderationNote}</p>
                )}
              </div>
            </div>
            <Link
              to="/dashboard/seller?tab=my_listings"
              className="font-semibold underline hover:opacity-80"
            >
              Manage in Seller Dashboard →
            </Link>
          </div>
        )}

        {listing.linkedAuctionId ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2457C5]/30 bg-[#10243A] px-4 py-3 text-xs text-white">
            <div className="flex items-center gap-2.5">
              <Gavel className="h-4 w-4 shrink-0 text-[#F29D38]" />
              <div>
                <p className="font-bold">
                  Also Scheduled in Official Global E-Auction ({listing.linkedAuctionCode || 'Verified Lot'})
                </p>
                <p className="text-[11px] text-[#B8C4D4]">
                  Prefer EMD-backed audited bidding? Participate directly in the official auction event.
                </p>
              </div>
            </div>
            <Link
              to={`/auction/${listing.linkedAuctionId}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2457C5] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D48A8]"
            >
              <span>View Official E-Auction Lot →</span>
            </Link>
          </div>
        ) : (
          listing.auctionSubmissionStatus &&
          listing.auctionSubmissionStatus !== 'none' &&
          listing.auctionSubmissionStatus !== 'rejected' && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2457C5]/25 bg-blue-50 px-4 py-2.5 text-xs text-[#10243A]">
              <div className="flex items-center gap-2">
                <Gavel className="h-4 w-4 shrink-0 text-[#2457C5]" />
                <span>
                  <strong>Official E-Auction Evaluation:</strong> This asset is currently{' '}
                  <span className="font-semibold uppercase">
                    {listing.auctionSubmissionStatus.replace(/_/g, ' ')}
                  </span>{' '}
                  for an audited Global E-Auction catalogue.
                </span>
              </div>
              <Link
                to="/auctions"
                className="font-semibold text-[#2457C5] hover:underline"
              >
                Explore E-Auctions →
              </Link>
            </div>
          )
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Gallery & Specs */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-md border border-[#E5EAF0] bg-white">
              <div className="aspect-[16/10] w-full bg-[#F5F7FA]">
                <AssetVisual
                  imageUrl={listing.images[selectedIdx]}
                  title={listing.title}
                  motif={listing.visualMotif}
                  auctionCode={listing.listingCode}
                  hsnCode={listing.hsnCode}
                  className="h-full w-full"
                />
              </div>

              {listing.images.length > 1 && (
                <div className="flex flex-wrap gap-2.5 border-t border-[#E5EAF0] bg-[#F5F7FA] p-3">
                  {listing.images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`h-16 w-24 overflow-hidden rounded-md border-2 transition-all ${
                        idx === selectedIdx
                          ? 'border-[#2457C5]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${listing.title} photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Product Overview &amp; Technical Details
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#667085]">
                {listing.description}
              </p>

              <dl className="mt-6 divide-y divide-[#E5EAF0] border-t border-[#E5EAF0]">
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-[#667085]">Condition</dt>
                  <dd className="col-span-2 font-semibold text-[#172B43]">{listing.condition}</dd>
                </div>
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-[#667085]">Available Stock</dt>
                  <dd className="col-span-2 font-mono font-semibold text-[#172B43] tabular-nums">
                    {listing.quantity} {listing.unit}
                  </dd>
                </div>
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-[#667085]">HSN &amp; GST Details</dt>
                  <dd className="col-span-2 font-mono font-semibold text-[#172B43]">
                    {listing.hsnCode || 'Standard'} ·{' '}
                    {listing.gstApplicable === false ? 'Exempt / Non-GST' : 'GST Tax Invoice Applicable'}
                  </dd>
                </div>
                {listing.materialType && (
                  <div className="grid grid-cols-3 py-3 text-xs">
                    <dt className="font-medium text-[#667085]">Material Grade</dt>
                    <dd className="col-span-2 font-semibold text-[#172B43]">{listing.materialType}</dd>
                  </div>
                )}
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-[#667085]">Posted On</dt>
                  <dd className="col-span-2 font-mono text-[#667085] tabular-nums">
                    {formatDateTime(listing.createdAt)}
                  </dd>
                </div>
                {listing.specifications.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-3 py-3 text-xs">
                    <dt className="font-medium text-[#667085]">{spec.label}</dt>
                    <dd className="col-span-2 font-semibold text-[#172B43]">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Right: Price, Seller Profile + Direct Inquiry, AND Admin Contact Desk */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs font-bold text-[#2457C5]">
                  {listing.listingCode} · {listing.categoryName}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAF0] px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:bg-[#F5F7FA]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(listing.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      compared
                        ? 'border-[#2457C5] bg-[#2457C5]/10 text-[#2457C5]'
                        : 'border-[#E5EAF0] text-[#667085] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    {compared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                    <span>{compared ? 'Comparing' : 'Compare'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(listing.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      watched
                        ? 'border-[#2457C5] bg-[#2457C5]/10 text-[#2457C5]'
                        : 'border-[#E5EAF0] text-[#667085] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${watched ? 'fill-current' : ''}`} />
                    <span>{watched ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportError('');
                      setReportSubmitted(false);
                      setReportOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAF0] px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    title="Report suspicious or inaccurate listing"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Report Ad</span>
                  </button>
                </div>
              </div>

              {copiedNotice && (
                <p className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  {copiedNotice}
                </p>
              )}

              <h1 className="mt-3 font-display text-xl font-bold leading-snug text-[#172B43] sm:text-2xl">
                {listing.title}
              </h1>

              <div className="mt-4 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-4">
                <p className="text-xs font-medium text-[#667085]">
                  Asking Price {listing.price > 0 ? `(${listing.priceUnit})` : ''}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                    {listing.price > 0 ? formatINR(listing.price) : 'Price on Request'}
                  </span>
                  <span className="text-xs font-semibold text-[#2457C5]">
                    {listing.price <= 0
                      ? 'Contact Seller'
                      : listing.negotiable
                      ? 'Negotiable'
                      : 'Fixed Price'}
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-[#667085]">
                  <MapPin className="h-3.5 w-3.5 text-[#2457C5]" />
                  <span>{listing.location}</span>
                </p>

                {/* Primary Industrial Transaction Quick Actions */}
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActionTab('order');
                      setOrderMode('buy_now');
                      setCreatedOrder(null);
                      setErrorMsg('');
                      document.getElementById('inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#2457C5] px-2 text-xs font-semibold text-white hover:bg-[#1D48A8] whitespace-nowrap"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>Buy Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionTab('order');
                      setOrderMode('negotiated');
                      setOrderOfferPrice(
                        listing.price > 0 ? String(Math.round(listing.price * 0.92)) : ''
                      );
                      setCreatedOrder(null);
                      setErrorMsg('');
                      document.getElementById('inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[#2457C5] bg-white px-2 text-xs font-semibold text-[#2457C5] hover:bg-[#2457C5]/5 whitespace-nowrap"
                  >
                    Negotiate Price
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionTab('order');
                      setOrderMode('bulk_order');
                      setOrderQty(Math.max(2, listing.quantity));
                      setOrderOfferPrice(
                        listing.price > 0 ? String(Math.round(listing.price * 0.9)) : ''
                      );
                      setCreatedOrder(null);
                      setErrorMsg('');
                      document.getElementById('inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs font-semibold text-[#172B43] hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
                  >
                    Bulk Order
                  </button>
                </div>
              </div>

              {/* Direct Seller Info */}
              <div className="mt-5 border-t border-[#E5EAF0] pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#172B43]">
                      <Building2 className="h-4 w-4 text-[#2457C5]" />
                      <span>{listing.sellerCompany}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#667085]">
                      Contact: {listing.sellerName} · {listing.sellerCity}
                    </p>
                    {listing.sellerVerified && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Verified Seller Business Profile</span>
                      </p>
                    )}
                  </div>
                  <Link
                    to={`/seller/${listing.sellerId}`}
                    className="rounded-lg border border-[#E5EAF0] px-2.5 py-1.5 text-xs font-semibold text-[#172B43] hover:border-[#2457C5] hover:text-[#2457C5] whitespace-nowrap"
                  >
                    Seller Profile →
                  </Link>
                </div>

                {user ? (
                  (listing.sellerPhone && listing.showPhonePublicly !== false) ||
                  (listing.sellerEmail && listing.showEmailPublicly !== false) ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {listing.sellerPhone && listing.showPhonePublicly !== false && (
                        <a
                          href={buildTelHref(listing.sellerPhone)}
                          className="inline-flex h-10 flex-1 min-w-[140px] items-center justify-center gap-1.5 rounded-lg bg-[#10243A] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>Call ({listing.sellerPhone})</span>
                        </a>
                      )}
                      {listing.sellerPhone &&
                        listing.showPhonePublicly !== false &&
                        listing.allowWhatsappContact !== false && (
                          <a
                            href={buildWhatsAppHref(
                              listing.sellerPhone,
                              `Hello ${listing.sellerCompany}, I am interested in ${listing.title} (${listing.listingCode}) on GLOBAL E-MARKETPLACE.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>WhatsApp Seller</span>
                          </a>
                        )}
                      {listing.sellerEmail && listing.showEmailPublicly !== false && (
                        <a
                          href={`mailto:${listing.sellerEmail}?subject=${encodeURIComponent(
                            `Inquiry for ${listing.listingCode}: ${listing.title}`
                          )}`}
                          className="inline-flex h-10 flex-1 min-w-[120px] items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#2457C5] hover:bg-white hover:text-[#2457C5]"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>Email Seller</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2.5 text-xs text-[#667085]">
                      Hidden by seller privacy — use the Direct Inquiry or Request Quote form below.
                    </div>
                  )
                ) : (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[#667085]">
                      <Lock className="h-3.5 w-3.5 text-[#2457C5]" />
                      {listing.showPhonePublicly === false && listing.showEmailPublicly === false
                        ? 'Private seller contact — use Direct Inquiry below'
                        : maskedPhone}
                    </span>
                    {!(listing.showPhonePublicly === false && listing.showEmailPublicly === false) && (
                      <Link
                        to="/login"
                        className="font-semibold text-[#2457C5] hover:underline"
                      >
                        Sign in to reveal contact →
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Send Direct Inquiry, Formal Quotation, or Buy Now / Negotiate / Bulk Order */}
              <div id="inquiry" className="mt-5 border-t border-[#E5EAF0] pt-5 scroll-mt-24">
                {user && isStaffRole(user.role) ? (
                  <div className="rounded-lg border border-[#2457C5]/25 bg-[#F5F7FA] p-4 text-xs text-[#10243A]">
                    <p className="font-bold text-[#10243A]">
                      Staff / Admin Moderation View ({ROLE_LABELS[user.role]})
                    </p>
                    <p className="mt-1 text-[#667085]">
                      Administrative and staff profiles do not place buyer inquiries, RFQs, or orders. Use the Admin Operations Console to review or moderate this listing.
                    </p>
                    <Link
                      to="/dashboard/admin?tab=marketplace_ads"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2457C5]"
                    >
                      Open in Admin Moderation →
                    </Link>
                  </div>
                ) : user?.role === 'seller' ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                    <p className="font-bold">Seller-Only Account Restriction</p>
                    <p className="mt-1">
                      Seller-only accounts cannot submit buyer inquiries, quotations, or purchase orders. Please sign in with a Buyer or Buyer + Seller account to procure this item.
                    </p>
                    <Link
                      to="/dashboard/seller"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2457C5]"
                    >
                      Return to Seller Console →
                    </Link>
                  </div>
                ) : (
                  <>
                <div className="flex rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActionTab('inquiry');
                      setErrorMsg('');
                    }}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      actionTab === 'inquiry'
                        ? 'bg-white text-[#10243A] shadow-2xs'
                        : 'text-[#667085] hover:text-[#172B43]'
                    }`}
                  >
                    Direct Inquiry
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionTab('quotation');
                      setErrorMsg('');
                    }}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      actionTab === 'quotation'
                        ? 'bg-white text-[#10243A] shadow-2xs'
                        : 'text-[#667085] hover:text-[#172B43]'
                    }`}
                  >
                    Request Quote
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionTab('order');
                      setErrorMsg('');
                    }}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      actionTab === 'order'
                        ? 'bg-white text-[#10243A] shadow-2xs'
                        : 'text-[#667085] hover:text-[#172B43]'
                    }`}
                  >
                    Buy / Negotiate
                  </button>
                </div>

                {actionTab === 'order' ? (
                  createdOrder ? (
                    <div className="mt-3 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                          <span>Order Logged · {createdOrder.orderCode}</span>
                        </div>
                        <span className="font-mono font-bold text-[#10243A]">
                          {formatINR(createdOrder.grandTotalINR)}
                        </span>
                      </div>
                      <p>
                        {createdOrder.orderStatus === 'negotiating'
                          ? `Your ${createdOrder.orderType === 'bulk_order' ? 'Bulk Order' : 'Negotiated'} offer at ${formatINR(createdOrder.agreedUnitPriceINR)} × ${createdOrder.quantity} has been sent to ${listing.sellerCompany}.`
                          : `Instant Buy Now invoice is ready. Complete settlement via Razorpay or Corporate NEFT/UPI UTR below.`}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutTarget({
                              targetType: 'order',
                              targetId: createdOrder.id,
                              title: `Order ${createdOrder.orderCode} · ${listing.title}`,
                            })
                          }
                          className="rounded-lg bg-[#2457C5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D48A8]"
                        >
                          Proceed to Payment / UTR
                        </button>
                        <Link
                          to={user?.role === 'both' ? '/dashboard/both?tab=orders' : '/dashboard/buyer?tab=orders'}
                          className="rounded-lg border border-[#10243A]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#10243A] hover:bg-slate-50"
                        >
                          Track in Buyer Dashboard →
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitOrder} className="mt-3 space-y-3">
                      {errorMsg && (
                        <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                          {errorMsg}
                        </p>
                      )}
                      {!user && (
                        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          <Link to="/login" className="font-semibold underline">
                            Sign in
                          </Link>{' '}
                          to place Buy Now, Negotiate Price, or Bulk Industrial Orders.
                        </p>
                      )}
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['buy_now', 'negotiated', 'bulk_order'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setOrderMode(mode)}
                            className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors ${
                              orderMode === mode
                                ? 'border-[#2457C5] bg-[#2457C5]/10 text-[#2457C5]'
                                : 'border-[#E5EAF0] bg-[#F5F7FA] text-[#667085]'
                            }`}
                          >
                            {mode === 'buy_now'
                              ? 'Buy Now'
                              : mode === 'negotiated'
                              ? 'Negotiate'
                              : 'Bulk Order'}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
                            Quantity ({listing.priceUnit.includes('MT') ? 'MT' : listing.unit})
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={orderQty}
                            onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value) || 1))}
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 font-mono text-xs text-[#172B43]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
                            {orderMode === 'buy_now' ? 'Fixed Asking Rate (₹)' : 'Your Offer Price (₹)'}
                          </label>
                          <input
                            type="number"
                            min={1}
                            readOnly={orderMode === 'buy_now'}
                            value={orderMode === 'buy_now' ? listing.price : orderOfferPrice}
                            onChange={(e) => setOrderOfferPrice(e.target.value)}
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 font-mono text-xs text-[#172B43]"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Delivery plant address & city *"
                        className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43]"
                      />
                      <textarea
                        rows={2}
                        value={orderNote}
                        onChange={(e) => setOrderNote(e.target.value)}
                        placeholder="Inspection preference, loading schedule, or commercial terms..."
                        className="w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-2.5 text-xs text-[#172B43]"
                      />
                      <label className="flex items-center gap-2 text-xs text-[#667085]">
                        <input
                          type="checkbox"
                          checked={inspectionWanted}
                          onChange={(e) => setInspectionWanted(e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-[#2457C5]"
                        />
                        <span>Include third-party material inspection before dispatch</span>
                      </label>

                      {(() => {
                        const unitP =
                          orderMode === 'buy_now'
                            ? listing.price
                            : Number(orderOfferPrice) || listing.price;
                        const sub = Math.round(unitP * Math.max(1, orderQty));
                        const gst = listing.gstApplicable !== false ? Math.round(sub * 0.18) : 0;
                        const feePct =
                          monetizationSettings.freeLaunchPhase ||
                          !monetizationSettings.commissionsEnabled
                            ? 0
                            : (monetizationSettings.transactionFeePercent ?? 1.5);
                        const fee = Math.round((sub * feePct) / 100);
                        return (
                          <div className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3 text-[11px] text-[#172B43]">
                            <div className="flex justify-between">
                              <span>Subtotal:</span>
                              <span className="font-mono tabular-nums">{formatINR(sub)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Estimated GST ({listing.gstApplicable !== false ? '18%' : '0%'}):</span>
                              <span className="font-mono tabular-nums">{formatINR(gst)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Escrow &amp; Transaction Fee ({feePct}%):</span>
                              <span className="font-mono tabular-nums">{formatINR(fee)}</span>
                            </div>
                            <div className="mt-1 flex justify-between border-t border-[#E5EAF0] pt-1 font-bold text-[#10243A]">
                              <span>Estimated Payable:</span>
                              <span className="font-mono tabular-nums">{formatINR(sub + gst + fee)}</span>
                            </div>
                          </div>
                        );
                      })()}

                      <button
                        type="submit"
                        disabled={sending || !user}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white hover:bg-[#1D48A8] disabled:opacity-50"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>
                          {sending
                            ? 'Submitting Order...'
                            : orderMode === 'buy_now'
                            ? 'Confirm Buy Now & Open GST Settlement'
                            : orderMode === 'bulk_order'
                            ? 'Submit Bulk Order Proposal'
                            : 'Send Price Counter-Offer'}
                        </span>
                      </button>
                    </form>
                  )
                ) : actionTab === 'inquiry' ? (
                  sentOk ? (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                      <div className="flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        <span>Inquiry Delivered to {listing.sellerCompany}</span>
                      </div>
                      <p className="mt-1">
                        Track seller replies inside your Buyer Dashboard under &ldquo;Sent Inquiries&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSentOk(false)}
                        className="mt-2 font-semibold underline"
                      >
                        Send follow-up message
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSellerInquiry} className="mt-3 space-y-2.5">
                      {errorMsg && (
                        <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                          {errorMsg}
                        </p>
                      )}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          placeholder="Your Name *"
                          className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                        />
                        <input
                          type="text"
                          value={buyerCompany}
                          onChange={(e) => setBuyerCompany(e.target.value)}
                          placeholder="Company Name"
                          className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                        />
                        <input
                          type="tel"
                          required
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          placeholder="Phone Number *"
                          className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                        />
                        <input
                          type="email"
                          required
                          value={buyerEmail}
                          onChange={(e) => setBuyerEmail(e.target.value)}
                          placeholder="Email *"
                          className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                        />
                        <input
                          type="text"
                          value={quantityRequired}
                          onChange={(e) => setQuantityRequired(e.target.value)}
                          placeholder={`Quantity (e.g. ${listing.quantity} ${listing.unit})`}
                          className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                        />
                        <input
                          type="number"
                          value={offerPrice}
                          onChange={(e) => setOfferPrice(e.target.value)}
                          placeholder="Offer Price (₹ optional)"
                          className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <textarea
                        rows={3}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Ask about inspection, GST billing, delivery terms, or negotiate pricing..."
                        className="w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D48A8] disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{sending ? 'Sending...' : 'Send Direct Seller Inquiry (Free)'}</span>
                      </button>
                    </form>
                  )
                ) : quoteSentCode ? (
                  <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      <span>Quotation Request Issued · {quoteSentCode}</span>
                    </div>
                    <p className="mt-1">
                      Track seller unit pricing, GST breakups, and validity terms in your Buyer Dashboard.
                    </p>
                    <button
                      type="button"
                      onClick={() => setQuoteSentCode('')}
                      className="mt-2 font-semibold underline"
                    >
                      Request another quote
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleRequestQuotation} className="mt-3 space-y-2.5">
                    {errorMsg && (
                      <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                        {errorMsg}
                      </p>
                    )}
                    {!user && (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        <Link to="/login" className="font-semibold underline">
                          Sign in
                        </Link>{' '}
                        to submit a formal tracked B2B quotation request.
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={quantityRequired}
                        onChange={(e) => setQuantityRequired(e.target.value)}
                        placeholder={`Required Qty (e.g. ${listing.quantity} ${listing.unit})`}
                        className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="number"
                        value={offerPrice}
                        onChange={(e) => setOfferPrice(e.target.value)}
                        placeholder="Target Rate (₹ optional)"
                        className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Specify delivery city, GST invoicing preference, inspection needs, or payment terms..."
                      className="w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sending || !user}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#10243A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5] disabled:opacity-50"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>{sending ? 'Submitting...' : 'Submit Formal Quotation Request'}</span>
                    </button>
                  </form>
                )}
                  </>
                )}

                <div className="mt-4 border-t border-[#E5EAF0] pt-3">
                  <Link
                    to={`/logistics-inspection?listingCode=${encodeURIComponent(listing.listingCode)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457C5] hover:underline"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    <span>Request Material Inspection or Transport for {listing.listingCode} →</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Module 1: Editable GLOBAL E-MARKETPLACE Desk Card on Product Detail Page */}
            <AdminContactCard
              variant="compact"
              sourcePage={`Product Detail (${listing.listingCode})`}
              defaultMaterial={listing.title}
              listingCode={listing.listingCode}
              heading="Need Managed Logistics or Inspection Help?"
            />
          </div>
        </div>

        {/* Similar Industrial Products */}
        {(() => {
          const activeOthers = listings.filter(
            (item) =>
              item.id !== listing.id &&
              !item.isDeleted &&
              item.status === 'active' &&
              (item.moderationStatus || 'approved') === 'approved'
          );
          const sameCategory = activeOthers.filter(
            (item) => item.categorySlug === listing.categorySlug
          );
          const sameType = activeOthers.filter(
            (item) =>
              item.categorySlug !== listing.categorySlug &&
              item.listingType === listing.listingType
          );
          const similarItems = [...sameCategory, ...sameType].slice(0, 4);
          if (similarItems.length === 0) return null;
          return (
            <section className="mt-12 border-t border-[#E5EAF0] pt-10">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#10243A]">
                    Similar Industrial Products
                  </h2>
                  <p className="mt-1 text-sm text-[#667085]">
                    Related {listing.categoryName.toLowerCase()} and {listing.listingType} inventory from verified sellers.
                  </p>
                </div>
                <Link
                  to={`/marketplace?category=${encodeURIComponent(listing.categorySlug)}`}
                  className="text-xs font-semibold text-[#2457C5] hover:underline"
                >
                  View All {listing.categoryName} →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {similarItems.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>
            </section>
          );
        })()}
      </div>

      <CheckoutPaymentModal
        isOpen={Boolean(checkoutTarget)}
        target={checkoutTarget}
        onClose={() => setCheckoutTarget(null)}
      />

      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10243A]/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E5EAF0] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5EAF0] pb-3">
              <div>
                <span className="font-mono text-[11px] font-bold text-[#2457C5]">
                  Moderation Alert · {listing.listingCode}
                </span>
                <h3 className="font-display text-lg font-bold text-[#10243A]">
                  Report Suspicious or Inaccurate Ad
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-lg p-1 text-[#667085] hover:bg-[#F5F7FA]"
                aria-label="Close report modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reportSubmitted ? (
              <div className="mt-4 space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <span>Report Submitted to Moderation Queue</span>
                </div>
                <p>
                  Our compliance and moderation desk will review {listing.listingCode} and take
                  action if policy violations are confirmed.
                </p>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-lg bg-[#10243A] px-4 py-2 font-semibold text-white hover:bg-[#2457C5]"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-3">
                {reportError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {reportError}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Issue Category *
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                  >
                    <option value="Fake / Fraudulent Listing">Fake / Fraudulent Listing</option>
                    <option value="Incorrect Price or Quantity">Incorrect Price or Quantity</option>
                    <option value="Already Sold / Unavailable">Already Sold / Unavailable</option>
                    <option value="Spam / Prohibited Material">Spam / Prohibited Material</option>
                    <option value="Misleading Photos">Misleading Photos</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={reportName}
                      onChange={(e) => setReportName(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Your Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={reportEmail}
                      onChange={(e) => setReportEmail(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Additional Details
                  </label>
                  <textarea
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Share why this ad appears suspicious, inaccurate, or outdated..."
                    className="mt-1 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-2.5 text-xs text-[#172B43]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="rounded-lg border border-[#E5EAF0] px-4 py-2 text-xs font-semibold text-[#667085]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

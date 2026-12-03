import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  Mail,
  MapPin,
  Phone,
  Scale,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useAuth } from '../../context/AuthContext';
import { listingService } from '../../services/listingService';
import { AssetVisual } from '../../components/common/AssetVisual';
import { AdminContactCard, buildTelHref } from '../../components/common/AdminContactCard';
import { MarketplaceListing } from '../../types';
import { formatDateTime, formatINR } from '../../utils/formatters';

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
  } = useMarketplace();

  const cached = listings.find((l) => l.id === id || l.listingCode === id);
  const [listing, setListing] = useState<MarketplaceListing | undefined>(cached);
  const [selectedIdx, setSelectedIdx] = useState(0);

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
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!id) return;
    listingService
      .getById(id, true)
      .then((fresh) => setListing(fresh))
      .catch(() => {
        if (cached) setListing(cached);
      });
  }, [id]);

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

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Link to="/marketplace" className="hover:text-[#0F172A]">
              Buy &amp; Sell Marketplace
            </Link>
            <span>/</span>
            <Link
              to={`/marketplace?category=${listing.categorySlug}`}
              className="hover:text-[#0F172A]"
            >
              {listing.categoryName}
            </Link>
            <span>/</span>
            <span className="font-mono font-semibold text-[#0F172A]">
              {listing.listingCode}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">{listing.views} views</span>
            </span>
            <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
              100% Free Direct Inquiry
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Gallery & Specs */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="aspect-[16/10] w-full">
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
                <div className="flex gap-3 border-t border-slate-200 bg-slate-50 p-3">
                  {listing.images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`h-16 w-24 overflow-hidden rounded border-2 ${
                        idx === selectedIdx
                          ? 'border-[#2563EB]'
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

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Product Overview &amp; Technical Details
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {listing.description}
              </p>

              <dl className="mt-6 divide-y divide-slate-100 border-t border-slate-100">
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-slate-500">Condition</dt>
                  <dd className="col-span-2 font-semibold text-[#0F172A]">{listing.condition}</dd>
                </div>
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-slate-500">Available Stock</dt>
                  <dd className="col-span-2 font-mono font-semibold text-[#0F172A] tabular-nums">
                    {listing.quantity} {listing.unit}
                  </dd>
                </div>
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-slate-500">HSN Code</dt>
                  <dd className="col-span-2 font-mono font-semibold text-[#0F172A]">
                    {listing.hsnCode || 'Standard'}
                  </dd>
                </div>
                <div className="grid grid-cols-3 py-3 text-xs">
                  <dt className="font-medium text-slate-500">Posted On</dt>
                  <dd className="col-span-2 font-mono text-slate-700 tabular-nums">
                    {formatDateTime(listing.createdAt)}
                  </dd>
                </div>
                {listing.specifications.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-3 py-3 text-xs">
                    <dt className="font-medium text-slate-500">{spec.label}</dt>
                    <dd className="col-span-2 font-medium text-[#0F172A]">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Right: Price, Seller Profile + Direct Inquiry, AND Admin Contact Desk */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold text-[#2563EB]">
                  {listing.listingCode} · {listing.categoryName}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(listing.id)}
                    className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium ${
                      compared
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {compared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                    <span>{compared ? 'Comparing' : 'Compare'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(listing.id)}
                    className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium ${
                      watched
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${watched ? 'fill-current' : ''}`} />
                    <span>{watched ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>

              <h1 className="mt-3 font-display text-xl font-bold leading-snug text-[#0F172A] sm:text-2xl">
                {listing.title}
              </h1>

              <div className="mt-4 rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
                <p className="text-xs text-slate-500">Asking Price ({listing.priceUnit})</p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {formatINR(listing.price)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700">
                    {listing.negotiable ? 'Negotiable' : 'Fixed Price'}
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>{listing.location}</span>
                </p>
              </div>

              {/* Direct Seller Info */}
              <div className="mt-5 border-t border-slate-100 pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      <span>{listing.sellerCompany}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Contact: {listing.sellerName} · {listing.sellerCity}
                    </p>
                    {listing.sellerVerified && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Verified Seller Business Profile</span>
                      </p>
                    )}
                  </div>
                  <Link
                    to={`/seller/${listing.sellerId}`}
                    className="rounded border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] whitespace-nowrap"
                  >
                    Seller Profile →
                  </Link>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <a
                    href={buildTelHref(listing.sellerPhone)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0F172A] text-xs font-semibold text-white hover:bg-[#1E293B]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Call Seller</span>
                  </a>
                  <a
                    href={`mailto:${listing.sellerEmail}?subject=${encodeURIComponent(
                      `Inquiry for ${listing.listingCode}: ${listing.title}`
                    )}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email Seller</span>
                  </a>
                </div>
              </div>

              {/* Send Direct Inquiry to Seller */}
              <div className="mt-5 border-t border-slate-200 pt-5">
                <h3 className="font-display text-sm font-bold text-[#0F172A]">
                  Send Free Inquiry to Seller
                </h3>
                {sentOk ? (
                  <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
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
                      <p className="rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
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
                        className="h-9 rounded-md border border-slate-300 px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={buyerCompany}
                        onChange={(e) => setBuyerCompany(e.target.value)}
                        placeholder="Company Name"
                        className="h-9 rounded-md border border-slate-300 px-2.5 text-xs"
                      />
                      <input
                        type="tel"
                        required
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="Phone Number *"
                        className="h-9 rounded-md border border-slate-300 px-2.5 text-xs"
                      />
                      <input
                        type="email"
                        required
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        placeholder="Email *"
                        className="h-9 rounded-md border border-slate-300 px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={quantityRequired}
                        onChange={(e) => setQuantityRequired(e.target.value)}
                        placeholder={`Quantity (e.g. ${listing.quantity} ${listing.unit})`}
                        className="h-9 rounded-md border border-slate-300 px-2.5 text-xs"
                      />
                      <input
                        type="number"
                        value={offerPrice}
                        onChange={(e) => setOfferPrice(e.target.value)}
                        placeholder="Offer Price (₹ optional)"
                        className="h-9 rounded-md border border-slate-300 px-2.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Ask about inspection, GST billing, delivery terms, or negotiate pricing..."
                      className="w-full rounded-md border border-slate-300 p-2.5 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{sending ? 'Sending...' : 'Send Direct Seller Inquiry (Free)'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Module 1: Editable GLOBAL E-AUCTION Desk Card on Product Detail Page */}
            <AdminContactCard
              variant="compact"
              sourcePage={`Product Detail (${listing.listingCode})`}
              defaultMaterial={listing.title}
              listingCode={listing.listingCode}
              heading="Need Managed Logistics or Inspection Help?"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

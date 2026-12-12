import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { authService } from '../../services/authService';
import { MarketplaceListing, SellerPublicProfile } from '../../types';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { buildTelHref } from '../../components/common/AdminContactCard';

function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export const SellerProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [seller, setSeller] = useState<SellerPublicProfile | null>(null);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let current = true;
    setLoading(true);
    setError('');
    authService
      .getSellerPublicProfile(id)
      .then((res) => {
        if (!current) return;
        setSeller(res.seller);
        setListings(res.listings);
      })
      .catch((err) => {
        if (current) setError((err as { message?: string }).message || 'Seller profile not found.');
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-16 text-center text-sm text-[#667085]">
        Loading company profile…
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#10243A]">
          Seller Profile Unavailable
        </h1>
        <p className="mt-2 text-sm text-[#667085]">{error}</p>
        <Link
          to="/marketplace"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#2457C5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D46A3]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457C5] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to marketplace</span>
        </Link>

        {/* Seller Header Banner */}
        <div className="mt-4 rounded-xl border border-[#E5EAF0] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                {seller.isFeaturedProfile && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#10243A] px-2.5 py-0.5 text-xs font-semibold text-[#F29D38]">
                    Featured Corporate Profile
                  </span>
                )}
                {seller.status === 'verified' ? (
                  <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Verified supplier</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-0.5 text-xs font-semibold text-[#667085]">
                    <span>Registered Seller</span>
                  </span>
                )}
                {seller.businessType && <span className="text-xs font-medium text-[#667085]">{seller.businessType}</span>}
              </div>

              <h1 className="mt-3 font-display text-2xl font-extrabold text-[#10243A] sm:text-3xl">
                {seller.companyName}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#667085]">
                <span className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[#2457C5]" />
                  <span>Primary Contact: {seller.name}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#2457C5]" />
                  <span>
                    {seller.city}, {seller.state}
                  </span>
                </span>
                {seller.yearEstablished && <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
                  <span>Established {seller.yearEstablished}</span>
                </span>}
                {seller.gstin && (
                  <span className="font-mono text-[#172B43]">GSTIN: {seller.gstin}</span>
                )}
              </div>

              {seller.aboutCompany && <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-[#172B43]">{seller.aboutCompany}</p>}

              {seller.categoriesHandled.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {seller.categoriesHandled.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1 text-xs font-medium text-[#172B43]"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col flex-wrap gap-2.5 sm:flex-row lg:w-60 lg:flex-col">
              {listings.length > 0 && <a className="easy-btn easy-btn-primary" href="#company-listings">Browse products ({listings.length})</a>}
              {seller.phone && seller.showPhonePublicly !== false && (
                <a
                  href={buildTelHref(seller.phone)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#10243A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1A3554]"
                >
                  <Phone className="h-4 w-4 text-[#F29D38]" />
                  <span>Call {seller.phone}</span>
                </a>
              )}
              {seller.phone &&
                seller.showPhonePublicly !== false &&
                seller.allowWhatsappContact !== false && (
                  <a
                    href={buildWhatsAppUrl(
                      seller.phone,
                      `Hello ${seller.companyName}, I viewed your business profile on GLOBAL E-MARKETPLACE.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp Seller</span>
                  </a>
                )}
              {seller.email && seller.showEmailPublicly !== false && (
                <a
                  href={`mailto:${seller.email}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#E5EAF0] bg-white px-4 text-xs font-semibold text-[#172B43] transition-colors hover:bg-[#F5F7FA]"
                >
                  <Mail className="h-4 w-4 text-[#2457C5]" />
                  <span>Email Business</span>
                </a>
              )}
              {(!seller.phone || seller.showPhonePublicly === false) &&
                (!seller.email || seller.showEmailPublicly === false) && (
                  <div className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3.5 py-2.5 text-xs text-[#667085]">
                    Direct phone/email hidden by seller privacy settings. Open any active listing below to send a direct B2B inquiry.
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Active Listings */}
        <div id="company-listings" className="mt-10 scroll-mt-40">
          <h2 className="font-display text-xl font-bold text-[#10243A]">
            Active Listings by {seller.companyName} ({listings.length})
          </h2>
          {listings.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#E5EAF0] bg-white p-10 text-center text-sm text-[#667085] shadow-sm">
              This company has no products listed right now.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

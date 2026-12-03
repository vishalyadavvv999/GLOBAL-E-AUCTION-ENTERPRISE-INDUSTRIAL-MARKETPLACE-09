import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { authService } from '../../services/authService';
import { MarketplaceListing, SellerPublicProfile } from '../../types';
import { ListingCard } from '../../components/marketplace/ListingCard';
import { buildTelHref } from '../../components/common/AdminContactCard';

export const SellerProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [seller, setSeller] = useState<SellerPublicProfile | null>(null);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    authService
      .getSellerPublicProfile(id)
      .then((res) => {
        setSeller(res.seller);
        setListings(res.listings);
      })
      .catch((err) => {
        setError((err as { message?: string }).message || 'Seller profile not found.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-16 text-center text-sm text-slate-600">
        Loading verified seller business profile...
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Seller Profile Unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Free Buy &amp; Sell Marketplace</span>
        </Link>

        {/* Seller Header Banner */}
        <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    {seller.status === 'verified' ? 'KYC & GST Verified Seller' : 'Registered Seller'}
                  </span>
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {seller.businessType}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold text-[#0F172A] sm:text-3xl">
                {seller.companyName}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  <span>Primary Contact: {seller.name}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>
                    {seller.city}, {seller.state}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>Est. {seller.yearEstablished}</span>
                </span>
                {seller.gstin && (
                  <span className="font-mono text-slate-700">GSTIN: {seller.gstin}</span>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700">{seller.aboutCompany}</p>

              {seller.categoriesHandled.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {seller.categoriesHandled.map((cat) => (
                    <span
                      key={cat}
                      className="rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:w-56 shrink-0">
              <a
                href={buildTelHref(seller.phone)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                <Phone className="h-4 w-4" />
                <span>Call {seller.phone}</span>
              </a>
              <a
                href={`mailto:${seller.email}`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Mail className="h-4 w-4" />
                <span>Email Business</span>
              </a>
            </div>
          </div>
        </div>

        {/* Active Listings */}
        <div className="mt-10">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            Active Listings by {seller.companyName} ({listings.length})
          </h2>
          {listings.length === 0 ? (
            <div className="mt-4 rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
              No active free marketplace ads currently listed by this seller.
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

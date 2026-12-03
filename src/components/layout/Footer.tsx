import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { buildTelHref, buildWhatsAppHref } from '../common/AdminContactCard';

export const Footer: React.FC = () => {
  const { contactInfo } = useMarketplace();
  const [downloadingZip, setDownloadingZip] = useState(false);

  const handleDownloadSourceZip = async () => {
    setDownloadingZip(true);
    try {
      const response = await fetch('/api/export-zip');
      if (!response.ok) throw new Error('Export endpoint unavailable');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'global-e-auction-marketplace-source.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.location.href = '/api/export-zip';
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <footer className="border-t border-slate-200 bg-[#0F172A] text-slate-300">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand + Dynamic Admin Contact Info */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-white"
            >
              GLOBAL E-AUCTION
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              GLOBAL E-AUCTION PRIVATE LIMITED — India&apos;s free B2B Buy &amp; Sell
              Industrial Marketplace combined with official enterprise E-Auctions,
              E-SCM, and E-Procurement solutions.
            </p>
            <div className="mt-5 space-y-2 text-xs text-slate-300">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>{contactInfo.address}</span>
              </div>
              {contactInfo.isApproved && contactInfo.enablePhone && contactInfo.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                  <a
                    href={buildTelHref(contactInfo.phone)}
                    className="font-mono hover:text-white tabular-nums"
                  >
                    {contactInfo.phone}
                  </a>
                  <span className="text-slate-500">({contactInfo.contactPersonName})</span>
                </div>
              )}
              {contactInfo.isApproved &&
                contactInfo.enableWhatsapp &&
                contactInfo.whatsappNumber && (
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                    <a
                      href={buildWhatsAppHref(contactInfo.whatsappNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono hover:text-white tabular-nums"
                    >
                      WhatsApp: {contactInfo.whatsappNumber}
                    </a>
                  </div>
                )}
              {contactInfo.isApproved && contactInfo.enableEmail && contactInfo.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <a
                    href={`mailto:${contactInfo.email}`}
                    className="hover:text-white"
                  >
                    {contactInfo.email}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Buy & Sell Marketplace Links */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-semibold text-white">Free Marketplace</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/marketplace" className="hover:text-white transition-colors">
                  Browse All Ads
                </Link>
              </li>
              <li>
                <Link to="/post-ad" className="hover:text-white transition-colors">
                  Post Free Product Ad
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white transition-colors">
                  16 Industrial Categories
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-white transition-colors">
                  Compare Listings
                </Link>
              </li>
            </ul>
          </div>

          {/* Core Categories */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-semibold text-white">Popular Categories</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  to="/marketplace?category=machinery"
                  className="hover:text-white transition-colors"
                >
                  Machinery &amp; CNC Equipment
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=ms-scrap"
                  className="hover:text-white transition-colors"
                >
                  MS Scrap, GI &amp; HMS Scrap
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=copper"
                  className="hover:text-white transition-colors"
                >
                  Copper, Aluminium &amp; Cable Scrap
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=electrical-items"
                  className="hover:text-white transition-colors"
                >
                  Electrical Items &amp; Batteries
                </Link>
              </li>
              <li>
                <Link
                  to="/auctions"
                  className="hover:text-white transition-colors"
                >
                  Official E-Auctions &amp; Bank Lots
                </Link>
              </li>
            </ul>
          </div>

          {/* Official Global E-Auction & Export ZIP */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-semibold text-white">GLOBAL E-AUCTION Services</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/upcoming-auctions" className="hover:text-white transition-colors">
                  Upcoming E-Auctions &amp; Catalogues
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  E-Auctions, E-SCM &amp; E-Procurement
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us &amp; Inquiries
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Buyer / Seller / Admin Portal
                </Link>
              </li>
              <li>
                <a
                  href="https://www.globaleauctions.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
                >
                  <span>globaleauctions.in</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleDownloadSourceZip}
                disabled={downloadingZip}
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#1E293B] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {downloadingZip ? 'Preparing ZIP...' : 'Export Complete ZIP'}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} GLOBAL E-AUCTION PRIVATE LIMITED. Normal Buy &amp; Sell
            marketplace is 100% Free during launch phase; official auctions follow EMD &amp; STC.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-white">
              EMD &amp; STC Terms
            </Link>
            <Link to="/contact" className="hover:text-white">
              Support Desk
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

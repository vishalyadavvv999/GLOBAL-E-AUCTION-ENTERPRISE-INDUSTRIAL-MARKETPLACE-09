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
import { BrandLogo } from '../common/BrandLogo';

export const Footer: React.FC = () => {
  const { contactInfo, monetizationSettings } = useMarketplace();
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
    <footer className="border-t border-[#E5EAF0] bg-[#10243A] text-[#C8D3E0]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand + Dynamic Contact Desk */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label="GLOBAL E-AUCTION Home" className="inline-block">
              <BrandLogo variant="dark" showTagline />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9FB0C4]">
              GLOBAL E-AUCTION PRIVATE LIMITED — India&apos;s free B2B Buy &amp; Sell
              Industrial Marketplace alongside audited enterprise E-Auctions, E-SCM, and
              E-Procurement services.
            </p>
            <div className="mt-5 space-y-2.5 text-xs text-[#D8E1EC]">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F29D38]" />
                <span className="leading-relaxed">{contactInfo.address}</span>
              </div>
              {contactInfo.isApproved && contactInfo.enablePhone && contactInfo.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                  <a
                    href={buildTelHref(contactInfo.phone)}
                    className="font-mono font-medium hover:text-white tabular-nums"
                  >
                    {contactInfo.phone}
                  </a>
                  <span className="text-[#8899AD]">({contactInfo.contactPersonName})</span>
                </div>
              )}
              {contactInfo.isApproved &&
                contactInfo.enableWhatsapp &&
                contactInfo.whatsappNumber && (
                  <div className="flex items-center gap-2.5">
                    <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                    <a
                      href={buildWhatsAppHref(contactInfo.whatsappNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-medium hover:text-white tabular-nums"
                    >
                      WhatsApp: {contactInfo.whatsappNumber}
                    </a>
                  </div>
                )}
              {contactInfo.isApproved && contactInfo.enableEmail && contactInfo.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                  <a href={`mailto:${contactInfo.email}`} className="hover:text-white">
                    {contactInfo.email}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Marketplace Links */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold text-white">Marketplace</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0C4]">
              <li>
                <Link to="/marketplace" className="hover:text-white transition-colors">
                  Buy Materials (Free)
                </Link>
              </li>
              <li>
                <Link to="/post-ad" className="hover:text-white transition-colors">
                  Post Free Product Ad
                </Link>
              </li>
              <li>
                <Link to="/bulk-upload" className="hover:text-white transition-colors">
                  Bulk Excel Upload
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white transition-colors">
                  All Industrial Categories
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-white transition-colors">
                  Compare Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Key Industrial Sectors */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-bold text-white">Industrial Sectors</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0C4]">
              <li>
                <Link
                  to="/marketplace?category=machinery"
                  className="hover:text-white transition-colors"
                >
                  CNC Machinery &amp; Presses
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=ms-scrap"
                  className="hover:text-white transition-colors"
                >
                  MS Scrap, GI &amp; HMS Lots
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=copper"
                  className="hover:text-white transition-colors"
                >
                  Copper, Aluminium &amp; Cables
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=electrical-items"
                  className="hover:text-white transition-colors"
                >
                  Electrical &amp; Factory Assets
                </Link>
              </li>
              <li>
                <Link to="/auctions" className="hover:text-white transition-colors">
                  Official E-Auctions &amp; Lots
                </Link>
              </li>
            </ul>
          </div>

          {/* Global E-Auction Official Services */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-bold text-white">GLOBAL E-AUCTION Desk</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0C4]">
              <li>
                <Link to="/sell-through-global" className="hover:text-white transition-colors">
                  Sell Assets via E-Auction
                </Link>
              </li>
              <li>
                <Link to="/logistics-inspection" className="hover:text-white transition-colors">
                  Inspection &amp; Logistics Support
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-white transition-colors">
                  {monetizationSettings.freeLaunchPhase
                    ? '100% Free Launch Policy'
                    : 'Plans & Promotions'}
                </Link>
              </li>
              <li>
                <Link to="/upcoming-auctions" className="hover:text-white transition-colors">
                  Upcoming Auctions &amp; Catalogues
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  E-Auctions, E-SCM &amp; Procurement
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us &amp; Inquiries
                </Link>
              </li>
              <li>
                <a
                  href="https://www.globaleauctions.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#D8E1EC] hover:text-white"
                >
                  <span>globaleauctions.in</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#F29D38]" />
                </a>
              </li>
            </ul>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleDownloadSourceZip}
                disabled={downloadingZip}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2A425E] bg-[#183350] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2457C5] hover:border-[#2457C5] disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloadingZip ? 'Preparing ZIP...' : 'Export Complete ZIP'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#1D3652] pt-8 text-xs text-[#8899AD] sm:flex-row sm:items-center">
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

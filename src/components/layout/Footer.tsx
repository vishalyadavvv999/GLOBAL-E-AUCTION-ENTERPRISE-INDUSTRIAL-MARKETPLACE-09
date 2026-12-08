import React from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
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

  return (
    <footer className="border-t border-[#E5EAF0] bg-[#10243A] text-[#C8D3E0]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Company Identity & Verified New Delhi Registered Office */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label="GLOBAL E-MARKETPLACE Home" className="inline-block">
              <BrandLogo variant="dark" showTagline />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9FB0C4]">
              GLOBAL E-MARKETPLACE — India&apos;s Industrial Marketplace for Smarter Trade. Operated by
              Global E-Auction Pvt. Ltd., uniting direct B2B buying &amp; selling with audited Forward,
              Reverse, and SARFAESI E-Auctions.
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
              {contactInfo.operatingHours && (
                <div className="flex items-center gap-2.5 text-[#9FB0C4]">
                  <Clock className="h-4 w-4 shrink-0 text-[#8899AD]" />
                  <span>{contactInfo.operatingHours}</span>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Marketplace & Categories */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-bold text-white">Marketplace</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0C4]">
              <li>
                <Link to="/marketplace" className="transition-colors hover:text-white">
                  Browse All Industrial Listings
                </Link>
              </li>
              <li>
                <Link to="/marketplace?type=scrap" className="transition-colors hover:text-white">
                  Scrap &amp; Metal Marketplace
                </Link>
              </li>
              <li>
                <Link to="/marketplace?type=machinery" className="transition-colors hover:text-white">
                  Machinery &amp; CNC Equipment
                </Link>
              </li>
              <li>
                <Link to="/post-ad" className="transition-colors hover:text-white">
                  Post Free Product Ad
                </Link>
              </li>
              <li>
                <Link to="/bulk-upload" className="transition-colors hover:text-white">
                  Bulk Excel Inventory Upload
                </Link>
              </li>
              <li>
                <Link to="/categories" className="transition-colors hover:text-white">
                  All Industrial Categories
                </Link>
              </li>
              <li>
                <Link to="/compare" className="transition-colors hover:text-white">
                  Compare Industrial Assets
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Official Auction Services */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-bold text-white">E-Auction Services</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0C4]">
              <li>
                <Link to="/auctions" className="transition-colors hover:text-white">
                  Official E-Auctions Portal
                </Link>
              </li>
              <li>
                <Link to="/upcoming-auctions" className="transition-colors hover:text-white">
                  Upcoming Auctions &amp; Catalogues
                </Link>
              </li>
              <li>
                <Link to="/live-auctions" className="transition-colors hover:text-white">
                  Live Bidding Rooms
                </Link>
              </li>
              <li>
                <Link to="/sell-through-global" className="transition-colors hover:text-white">
                  Sell Through Global E-Auction
                </Link>
              </li>
              <li>
                <Link to="/services" className="transition-colors hover:text-white">
                  E-SCM &amp; E-Procurement Suite
                </Link>
              </li>
              <li>
                <Link to="/logistics-inspection" className="transition-colors hover:text-white">
                  Inspection &amp; Logistics Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Company & Official Portal */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold text-white">Company</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0C4]">
              <li>
                <Link to="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-white">
                  About Us &amp; Governance
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="transition-colors hover:text-white">
                  {monetizationSettings.freeLaunchPhase
                    ? 'Free Launch Policy'
                    : 'Memberships & Plans'}
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-white">
                  Account Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-white">
                  Business Registration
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
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#1D3652] pt-7 text-xs text-[#8899AD] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Global E-Auction Pvt. Ltd. All rights reserved. Registered
            Office: S-10, Star City Mall, Mayur Vihar Phase-I Extension, New Delhi – 110091.
          </p>
          <div className="flex items-center gap-5 shrink-0">
            <Link to="/about" className="hover:text-white">
              EMD &amp; STC Framework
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

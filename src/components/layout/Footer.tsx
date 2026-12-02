import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';

export const Footer: React.FC = () => {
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
      a.download = 'global-e-auction-source.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: prompt user if running purely static without server
      window.location.href = '/api/export-zip';
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <footer className="border-t border-slate-200 bg-[#0F172A] text-slate-300">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-white"
            >
              GLOBAL E-AUCTION
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Enterprise B2B industrial e-auction marketplace specializing in ferrous &amp;
              non-ferrous scrap, precision machinery, electrical switchgear, bank recovery
              assets, and corporate plant liquidation.
            </p>
            <div className="mt-5 space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                <span>Mumbai · Pune · Ahmedabad · Chennai · Bengaluru</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="font-mono tabular-nums">+91 22 4890 7700</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <span>desk@globaleauctions.in</span>
              </div>
            </div>
          </div>

          {/* Marketplace Links */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-semibold text-white">Marketplace</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/marketplace" className="hover:text-white transition-colors">
                  All Auction Lots
                </Link>
              </li>
              <li>
                <Link to="/live-auctions" className="hover:text-white transition-colors">
                  Live Auctions
                </Link>
              </li>
              <li>
                <Link to="/upcoming-auctions" className="hover:text-white transition-colors">
                  Upcoming Schedule
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white transition-colors">
                  19 Industry Sectors
                </Link>
              </li>
            </ul>
          </div>

          {/* Key Sectors */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-semibold text-white">Core Categories</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  to="/marketplace?category=industrial-machinery"
                  className="hover:text-white transition-colors"
                >
                  Industrial &amp; CNC Machinery
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=copper-scrap"
                  className="hover:text-white transition-colors"
                >
                  Copper &amp; Non-Ferrous Scrap
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=ferrous-scrap"
                  className="hover:text-white transition-colors"
                >
                  Ferrous &amp; MS Melting Scrap
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=bank-auctions"
                  className="hover:text-white transition-colors"
                >
                  SARFAESI &amp; Bank Auctions
                </Link>
              </li>
              <li>
                <Link
                  to="/marketplace?category=electrical-equipment"
                  className="hover:text-white transition-colors"
                >
                  Transformers &amp; Switchgear
                </Link>
              </li>
            </ul>
          </div>

          {/* Corporate & Project Archive */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-semibold text-white">Company &amp; Portals</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Global E-Auction
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  Enterprise Liquidation Services
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Buyer / Seller / Admin Login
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
                  {downloadingZip ? 'Preparing ZIP...' : 'Download Source ZIP'}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} GLOBAL E-AUCTION. All rights reserved. Sample
            marketplace data displayed for demonstration.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-white">
              Auction Terms
            </Link>
            <Link to="/contact" className="hover:text-white">
              Compliance &amp; KYC
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

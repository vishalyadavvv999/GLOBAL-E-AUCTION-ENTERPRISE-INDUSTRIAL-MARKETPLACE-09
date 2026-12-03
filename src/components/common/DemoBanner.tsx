import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';

interface DemoBannerProps {
  className?: string;
}

export const DemoBanner: React.FC<DemoBannerProps> = ({ className = '' }) => {
  const { monetizationSettings, siteBannerText } = useMarketplace();

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 border border-blue-200 bg-blue-50/80 px-4 py-2 text-xs text-slate-700 ${className}`}
    >
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" />
        <span>
          <strong className="font-semibold text-[#0F172A]">
            {monetizationSettings.freeLaunchPhase
              ? '100% Free Buy & Sell Marketplace'
              : 'GLOBAL E-AUCTION Marketplace'}
            :
          </strong>{' '}
          {siteBannerText}
        </span>
      </div>
      <span className="font-mono text-[11px] font-medium text-[#2563EB]">
        Official E-Auctions Separate · EMD/STC Apply
      </span>
    </div>
  );
};

import React from 'react';
import { Info } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';

export const DemoBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { siteBannerText } = useMarketplace();

  return (
    <div
      className={`flex items-center gap-2.5 border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700 ${className}`}
    >
      <Info className="h-4 w-4 shrink-0 text-[#2563EB]" />
      <span>{siteBannerText}</span>
    </div>
  );
};

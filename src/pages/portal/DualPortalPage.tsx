import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BuyerDashboard } from '../buyer/BuyerDashboard';
import { SellerDashboard } from '../seller/SellerDashboard';

export const DualPortalPage: React.FC = () => {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'seller' | 'buyer'>(params.get('mode') === 'buyer' ? 'buyer' : 'seller');

  const workspaceSwitcher = (
    <div
      className="inline-flex items-center rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-0.5"
      role="tablist"
      aria-label="Dual trade workspace mode"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'seller'}
        onClick={() => setMode('seller')}
        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
          mode === 'seller'
            ? 'bg-[#2457C5] text-white'
            : 'text-[#667085] hover:text-[#10243A]'
        }`}
      >
        Seller Mode
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'buyer'}
        onClick={() => setMode('buyer')}
        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
          mode === 'buyer'
            ? 'bg-[#2457C5] text-white'
            : 'text-[#667085] hover:text-[#10243A]'
        }`}
      >
        Buyer Mode
      </button>
    </div>
  );

  if (mode === 'buyer') {
    return (
      <BuyerDashboard
        portalTitleOverride="Buyer + Seller Portal"
        dualWorkspaceSwitcher={workspaceSwitcher}
      />
    );
  }

  return (
    <SellerDashboard
      portalTitleOverride="Buyer + Seller Portal"
      dualWorkspaceSwitcher={workspaceSwitcher}
    />
  );
};

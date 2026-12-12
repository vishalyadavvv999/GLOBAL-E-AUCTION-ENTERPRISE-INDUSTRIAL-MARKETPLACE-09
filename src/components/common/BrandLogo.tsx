import React from 'react';
import { useSiteAsset, useSiteContent } from '../../cms/SiteContentProvider';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  showTagline?: boolean;
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  showTagline = false,
  compact = false,
  className = '',
}) => {
  const isDarkBg = variant === 'dark';
  const { content } = useSiteContent();
  const logo = useSiteAsset(content.brand.logo);

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      {logo.url ? <img src={logo.url} alt={logo.alt} className="gem-logo-mark h-9 w-9 object-contain" /> : <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`gem-logo-mark shrink-0 ${compact ? 'h-8 w-8' : 'h-8 w-8 sm:h-9 sm:w-9'}`}
      >
        <rect
          x="0.5"
          y="0.5"
          width="35"
          height="35"
          rx="6.5"
          fill={isDarkBg ? '#204564' : '#10263D'}
          stroke={isDarkBg ? '#2B4E76' : '#10243A'}
        />
        <path
          d="M20.5 11H12.5C11.1193 11 10 12.1193 10 13.5V22.5C10 23.8807 11.1193 25 12.5 25H23.5C24.8807 25 26 23.8807 26 22.5V18H18.5"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M18.5 14.5H26"
          stroke="#92C8FA"
          strokeWidth="2.25"
          strokeLinecap="square"
        />
        <rect x="23" y="9.5" width="4" height="4" rx="0.75" fill="#92C8FA" />
      </svg>}

      <div className="gem-wordmark flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight whitespace-nowrap ${
            compact ? 'text-[13px]' : 'text-[13.5px] sm:text-[15.5px]'
          } ${isDarkBg ? 'text-white' : 'text-[#10243A]'}`}
        >
          GLOBAL{' '}
          <span className={isDarkBg ? 'text-[#C8E4FF]' : 'text-[#18588E]'}>
            E-MARKETPLACE
          </span>
        </span>
        {showTagline && (
          <span
            className={`mt-1 text-[10.5px] font-medium tracking-normal whitespace-nowrap ${
              isDarkBg ? 'text-[#9FB0C4]' : 'text-[#667085]'
            }`}
          >
            Connecting Industries. Enabling Global Trade.
          </span>
        )}
      </div>
    </div>
  );
};

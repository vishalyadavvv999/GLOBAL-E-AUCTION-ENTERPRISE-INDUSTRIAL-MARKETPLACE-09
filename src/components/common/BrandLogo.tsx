import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  showTagline?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  showTagline = false,
  className = '',
}) => {
  const isDarkBg = variant === 'dark';

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={isDarkBg ? '#183350' : '#10243A'}
        />
        {/* Outer precision hexagon frame */}
        <path
          d="M18 7L27.5 12.5V23.5L18 29L8.5 23.5V12.5L18 7Z"
          stroke={isDarkBg ? '#E5EAF0' : '#FFFFFF'}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Royal blue G-beam / trade bridge */}
        <path
          d="M23.2 14.8C21.9 13.4 20.1 12.6 18 12.6C14.8 12.6 12.4 15 12.4 18C12.4 21 14.8 23.4 18 23.4C20.9 23.4 23 21.5 23.4 18.8H18.2"
          stroke="#2457C5"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Single orange precision indicator node */}
        <circle cx="24.5" cy="18.8" r="2.1" fill="#F29D38" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-[15px] font-extrabold tracking-tight whitespace-nowrap ${
            isDarkBg ? 'text-white' : 'text-[#10243A]'
          }`}
        >
          GLOBAL <span className="text-[#2457C5]">E-AUCTION</span>
        </span>
        {showTagline && (
          <span
            className={`mt-1 text-[10px] font-semibold tracking-wider uppercase whitespace-nowrap ${
              isDarkBg ? 'text-[#9FB0C4]' : 'text-[#667085]'
            }`}
          >
            Industrial Marketplace
          </span>
        )}
      </div>
    </div>
  );
};

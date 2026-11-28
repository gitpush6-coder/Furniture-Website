import React from 'react';
import { Link } from 'react-router-dom';

const ADMIN_SHORTCUT_CLICKS = 5;
const ADMIN_SHORTCUT_WINDOW_MS = 3000;
let consecutiveLogoClicks = 0;
let lastLogoClickTime = 0;

/**
 * Unified AP Furniture brand lockup combining an architectural timber-joinery
 * AP monogram SVG with serif + spaced sans wordmark tailored for light and dark surfaces.
 */
export const Logo = ({
  variant = 'default',
  className = '',
  showTagline = true,
  compactOnMobile = false,
  onClick,
}) => {
  const isLight = variant === 'light';

  const handleLogoClick = (event) => {
    const now = Date.now();
    if (now - lastLogoClickTime > ADMIN_SHORTCUT_WINDOW_MS) {
      consecutiveLogoClicks = 0;
    }
    lastLogoClickTime = now;
    consecutiveLogoClicks += 1;

    if (consecutiveLogoClicks >= ADMIN_SHORTCUT_CLICKS) {
      event.preventDefault();
      consecutiveLogoClicks = 0;
      lastLogoClickTime = 0;
      window.location.assign('/admin/');
      return;
    }

    if (typeof onClick === 'function') {
      onClick(event);
    }
  };

  return (
    <Link
      to="/"
      onClick={handleLogoClick}
      className={`inline-flex items-center ${
        compactOnMobile ? 'gap-2 sm:gap-3' : 'gap-3'
      } group select-none min-w-0 lg:shrink-0 ${className}`}
      aria-label="AP Furniture Home"
    >
      {/* Bespoke Architectural AP Monogram Crest */}
      <span
        className={`${
          compactOnMobile ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-11 h-11'
        } inline-flex items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 shadow-soft shrink-0 overflow-hidden ${
          isLight
            ? 'ring-1 ring-[#B99A62]/50 bg-[#19352A]'
            : 'ring-1 ring-[#B99A62]/40 bg-[#244B3C]'
        }`}
      >
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
          aria-hidden="true"
        >
          <rect width="100" height="100" rx="22" fill={isLight ? '#19352A' : '#244B3C'} />
          <rect
            x="8.5"
            y="8.5"
            width="83"
            height="83"
            rx="15"
            stroke="#B99A62"
            strokeWidth="2"
            strokeOpacity={isLight ? '0.85' : '0.72'}
          />
          {/* Left Architectural 'A' Truss */}
          <path
            d="M23 71L39 27L52 63"
            stroke="#FAF9F6"
            strokeWidth="5.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M29.5 54H46.5"
            stroke="#B99A62"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Interlocking 'P' Sharing Central Vertical Stile */}
          <path
            d="M52 71V27H64.5C73.5 27 79 32.2 79 40.5C79 48.8 73.5 54 64.5 54H52"
            stroke="#FAF9F6"
            strokeWidth="5.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Architectural Brass Plinth & Joinery Pin */}
          <path
            d="M23 79H67"
            stroke="#B99A62"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeOpacity="0.92"
          />
          <circle cx="75.5" cy="79" r="3.2" fill="#B99A62" />
        </svg>
      </span>

      {/* Brand Wordmark */}
      <div className="flex flex-col min-w-0">
        <div className="flex items-baseline whitespace-nowrap">
          <span
            className={`font-serif ${
              compactOnMobile
                ? 'text-base min-[375px]:text-lg lg:text-xl xl:text-2xl'
                : 'text-xl sm:text-2xl'
            } font-bold tracking-[0.05em] transition-colors ${
              isLight ? 'text-[#FAF9F6]' : 'text-primary'
            }`}
          >
            AP
          </span>
          <span
            className={`font-sans ${
              compactOnMobile
                ? 'text-[11px] min-[375px]:text-sm lg:text-base xl:text-[18px] tracking-[0.12em] lg:tracking-[0.15em] xl:tracking-[0.2em] ml-1.5'
                : 'text-base sm:text-[19px] tracking-[0.2em] ml-2'
            } font-semibold ${isLight ? 'text-[#EAE4D8]' : 'text-brandText'}`}
          >
            FURNITURE
          </span>
        </div>

        {showTagline && (
          <span
            className={`${
              compactOnMobile ? 'hidden sm:block' : 'block'
            } text-[9px] uppercase tracking-[0.2em] xl:tracking-[0.25em] font-semibold mt-0.5 whitespace-nowrap ${
              isLight ? 'text-accent-light' : 'text-accent'
            }`}
          >
            EST. 2026 • LIVING CRAFT
          </span>
        )}
      </div>
    </Link>
  );
};

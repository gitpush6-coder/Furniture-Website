import React from 'react';
import { Link } from 'react-router-dom';
import { WifiOff, RefreshCw } from 'lucide-react';
import { usePwa } from '../../context/PwaContext';

/**
 * Slim storefront offline status bar rendered cleanly whenever internet drops.
 */
export const OfflineNoticeBanner = () => {
  const { isOnline } = usePwa();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 border-b border-amber-200 text-amber-950"
    >
      <div className="container-custom py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          <WifiOff className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5 sm:mt-0" />
          <span className="leading-snug">
            <strong>Offline mode:</strong> Live inventory, checkout, orders, and inquiries require an active internet connection.
          </span>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-brandBg font-semibold hover:bg-primary-dark transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
          <Link
            to="/offline"
            className="px-3 py-1 rounded-full border border-amber-300 bg-white text-amber-950 font-semibold hover:bg-amber-100/60 transition-colors"
          >
            Help
          </Link>
        </div>
      </div>
    </div>
  );
};

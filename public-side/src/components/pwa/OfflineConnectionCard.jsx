import React from 'react';
import { Link } from 'react-router-dom';
import { WifiOff, RefreshCw, Home } from 'lucide-react';

/**
 * Branded connection-required card displayed on transactional or private pages
 * (Checkout, My Orders, Order Details, My Messages, Message Details) when offline.
 * Never displays stale cached order/message statuses or fake inventory.
 */
export const OfflineConnectionCard = ({
  title = 'Internet Connection Required',
  message = 'This section relies on live Cloud Firestore data and cannot run offline.',
  onRetry,
  backTo = '/',
  backLabel = 'Return to Home',
}) => {
  const handleRetry = () => {
    if (typeof onRetry === 'function') {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white rounded-3xl p-8 sm:p-10 border border-secondary-dark/60 shadow-soft text-center max-w-xl mx-auto space-y-5"
    >
      <div className="w-16 h-16 mx-auto rounded-3xl bg-secondary-light border border-secondary-dark/50 flex items-center justify-center text-primary">
        <WifiOff className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <span className="inline-block text-[11px] font-bold uppercase tracking-[0.18em] text-accent-hover">
          Offline Detected
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
          {title}
        </h2>
        <p className="text-sm text-brandText-muted leading-relaxed max-w-md mx-auto">
          {message}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleRetry}
          className="btn-primary px-6 py-3 text-sm font-semibold inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry Connection</span>
        </button>

        <Link
          to={backTo}
          className="btn-secondary px-5 py-3 text-sm font-semibold inline-flex items-center gap-2"
        >
          <Home className="w-4 h-4 text-primary" />
          <span>{backLabel}</span>
        </Link>
      </div>
    </div>
  );
};

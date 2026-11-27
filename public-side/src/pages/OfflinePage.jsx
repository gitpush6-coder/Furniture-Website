import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { WifiOff, RefreshCw, Home, ShoppingBag } from 'lucide-react';
import { usePwa } from '../context/PwaContext';
import { useCart } from '../context/CartContext';

/**
 * Branded AP Furniture offline fallback page (/offline) styled to match the storefront.
 * Recovers cleanly when connectivity returns without showing fake stock or stale account data.
 */
export const OfflinePage = () => {
  const { isOnline } = usePwa();
  const { cartCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Offline | AP Furniture';
  }, []);

  const handleRetry = () => {
    if (navigator.onLine) {
      navigate('/', { replace: true });
    } else {
      window.location.reload();
    }
  };

  return (
    <main className="min-h-[75vh] bg-[#FAF9F6] py-12 sm:py-16 flex items-center">
      <div className="container-custom max-w-2xl">
        <div className="bg-white rounded-3xl p-7 sm:p-12 border border-secondary-dark/60 shadow-card text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="AP Furniture"
              className="w-16 h-16 rounded-2xl border border-secondary-dark/40 shadow-soft"
            />
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-light border border-secondary-dark/50 text-xs font-bold uppercase tracking-wider text-primary">
              <WifiOff className="w-3.5 h-3.5 text-accent-hover" />
              <span>{isOnline ? 'Connection Restored' : 'You Are Offline'}</span>
            </span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
              {isOnline ? 'Back Online — Ready to Continue' : 'Internet Connection Unavailable'}
            </h1>
            <p className="text-sm sm:text-base text-brandText-muted max-w-lg mx-auto leading-relaxed">
              {isOnline
                ? 'Your internet connection is back. Return to the storefront to browse live furniture collections, place Cash on Delivery orders, or view real-time order and message status.'
                : 'Live catalogue availability, Cash on Delivery checkout, My Orders, and My Messages require an active internet connection so you never see outdated prices or statuses.'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-secondary-light/80 border border-secondary-dark/40 text-left text-xs sm:text-sm text-brandText space-y-2">
            <p className="font-semibold text-primary">Steps to reconnect:</p>
            <ul className="list-disc pl-5 space-y-1 text-brandText-muted">
              <li>Check Wi-Fi or mobile network reception on your device.</li>
              <li>Disable Airplane Mode if enabled, then tap Retry Connection below.</li>
              {cartCount > 0 && (
                <li>
                  Your local shopping bag ({cartCount}{' '}
                  {cartCount === 1 ? 'item' : 'items'}) remains safely saved in this browser for checkout once online.
                </li>
              )}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className="btn-primary px-6 py-3 text-sm font-semibold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isOnline ? 'Continue to Storefront' : 'Retry Connection'}</span>
            </button>

            <Link
              to="/"
              className="btn-secondary px-5 py-3 text-sm font-semibold inline-flex items-center gap-2"
            >
              <Home className="w-4 h-4 text-primary" />
              <span>Home</span>
            </Link>

            {cartCount > 0 && (
              <Link
                to="/cart"
                className="btn-outline px-5 py-3 text-sm font-semibold inline-flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>View Saved Bag ({cartCount})</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

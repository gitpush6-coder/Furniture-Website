import React from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { usePwa } from '../../context/PwaContext';

/**
 * Unobtrusive update notification displayed only when a new service worker is waiting
 * and no sensitive operation (checkout / order submission / message send) is active.
 */
export const UpdateAvailableBanner = () => {
  const { showUpdateBanner, isUpdating, applyUpdate, dismissUpdate } = usePwa();

  if (!showUpdateBanner) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Application update available"
      className="fixed bottom-4 left-3 right-3 sm:left-5 sm:right-auto sm:max-w-sm z-50"
    >
      <div className="bg-primary text-brandBg rounded-2xl border border-accent/40 shadow-elevated p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0 text-accent">
          <Sparkles className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-serif text-sm font-bold text-white leading-tight">
                Update Available
              </p>
              <p className="text-[11px] text-secondary/90 mt-0.5 leading-snug">
                A newer version of AP Furniture is ready to load.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissUpdate}
              disabled={isUpdating}
              aria-label="Dismiss update notification"
              className="p-1 text-secondary/70 hover:text-white rounded-full hover:bg-white/10 transition-colors flex-shrink-0 disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={applyUpdate}
              disabled={isUpdating}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isUpdating ? 'animate-spin' : ''}`}
              />
              <span>{isUpdating ? 'Updating...' : 'Update Now'}</span>
            </button>

            <button
              type="button"
              onClick={dismissUpdate}
              disabled={isUpdating}
              className="px-3 py-1.5 rounded-full text-xs font-medium text-secondary hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

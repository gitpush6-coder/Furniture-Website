import React from 'react';
import {
  Download,
  Share,
  PlusSquare,
  X,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { usePwa } from '../../context/PwaContext';

/**
 * Non-intrusive AP Furniture app installation prompt for Chromium browsers,
 * retry guidance after native dialog cancellation, and concise iOS Safari instructions.
 */
export const InstallAppPrompt = () => {
  const {
    showInstallBanner,
    canInstallChromium,
    canShowIosInstall,
    wasInstallCancelled,
    installCooldownHelpOpen,
    promptInstall,
    dismissInstallPrompt,
    closeInstallHelper,
  } = usePwa();

  if (!showInstallBanner) return null;

  const handleClose = () => {
    if (installCooldownHelpOpen) {
      closeInstallHelper();
    } else {
      dismissInstallPrompt();
    }
  };

  return (
    <aside
      aria-label="Install AP Furniture App"
      className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-40"
    >
      <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-secondary-dark/60 shadow-elevated p-4 flex items-start gap-3">
        <img
          src="/icons/icon-192.png"
          alt="AP Furniture icon"
          className="w-11 h-11 rounded-xl flex-shrink-0 border border-secondary-dark/40"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-serif text-sm font-bold text-primary leading-tight">
                {wasInstallCancelled && !canInstallChromium
                  ? 'Installation Cancelled'
                  : 'Install AP Furniture'}
              </p>
              <p className="text-[11px] text-brandText-muted mt-0.5 leading-snug">
                {canInstallChromium
                  ? 'Add to your home screen for quick full-screen browsing.'
                  : canShowIosInstall
                  ? 'Install on your iPhone or iPad directly from Safari.'
                  : 'Browser paused the automatic install popup after cancellation. You can retry anytime from the Header or Footer Install button, use the browser menu / address-bar Install icon, or refresh the page.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Dismiss install prompt"
              className="p-1 text-brandText-muted hover:text-primary rounded-full hover:bg-secondary/50 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {canInstallChromium ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={promptInstall}
                className="btn-primary py-2 px-4 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {wasInstallCancelled ? (
                  <RotateCcw className="w-3.5 h-3.5" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{wasInstallCancelled ? 'Retry Install' : 'Install App'}</span>
              </button>
              <button
                type="button"
                onClick={dismissInstallPrompt}
                className="px-3 py-2 text-xs font-medium text-brandText-muted hover:text-primary rounded-full hover:bg-secondary/40 transition-colors"
              >
                Not Now
              </button>
            </div>
          ) : canShowIosInstall ? (
            <div className="mt-2.5 p-2.5 rounded-xl bg-secondary-light border border-secondary-dark/40 text-[11px] text-brandText space-y-1">
              <p className="flex items-center gap-1.5 flex-wrap">
                <span>1. Tap</span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <Share className="w-3.5 h-3.5" /> Share
                </span>
                <span>in Safari</span>
              </p>
              <p className="flex items-center gap-1.5 flex-wrap">
                <span>2. Select</span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <PlusSquare className="w-3.5 h-3.5" /> Add to Home Screen
                </span>
              </p>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-primary py-2 px-4 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh to Retry</span>
              </button>
              <button
                type="button"
                onClick={dismissInstallPrompt}
                className="px-3 py-2 text-xs font-medium text-brandText-muted hover:text-primary rounded-full hover:bg-secondary/40 transition-colors"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

import React from 'react';
import { AlertCircle, Package, RefreshCw } from 'lucide-react';

export const CatalogStatusState = ({
  loading,
  error,
  empty,
  emptyTitle = 'No Items Available',
  emptyDescription = 'The catalogue currently contains no published pieces.',
  onRetry,
  skeletonCount = 4,
}) => {
  if (loading) {
    return (
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8"
        aria-busy="true"
        aria-label="Loading catalogue"
      >
        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-soft animate-pulse"
          >
            <div className="aspect-square bg-[#EAE4D8]/60" />
            <div className="p-5 space-y-3">
              <div className="h-3 w-20 bg-[#EAE4D8] rounded" />
              <div className="h-5 w-3/4 bg-[#EAE4D8] rounded" />
              <div className="h-4 w-1/3 bg-[#EAE4D8] rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="bg-red-50 border border-red-200 rounded-3xl p-6 sm:p-8 text-center max-w-xl mx-auto space-y-3"
      >
        <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
        <h3 className="font-serif text-xl font-bold text-red-900">
          Catalogue Temporarily Unavailable
        </h3>
        <p className="text-xs sm:text-sm text-red-800 leading-relaxed">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Loading</span>
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center border border-gray-200/70 shadow-soft max-w-lg mx-auto">
        <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <h3 className="font-serif text-xl font-bold text-primary">{emptyTitle}</h3>
        <p className="text-xs sm:text-sm text-brandText-muted mt-2">{emptyDescription}</p>
      </div>
    );
  }

  return null;
};

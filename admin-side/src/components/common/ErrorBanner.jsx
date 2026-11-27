import React from 'react';
import { AlertTriangle, Database, Lock, RefreshCw } from 'lucide-react';

export const ErrorBanner = ({ status, title, message, onRetry }) => {
  if (!message && !title) return null;

  const isPerm = status === 'permission-denied';
  const isIndex = status === 'index-required';
  const isWarning = isPerm || isIndex;

  return (
    <div
      role={isWarning ? 'status' : 'alert'}
      className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isWarning
          ? 'bg-amber-50 border-amber-200 text-amber-950'
          : 'bg-red-50 border-red-200 text-red-900'
      }`}
    >
      <div className="flex items-start gap-3">
        {isPerm ? (
          <Lock className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        ) : isIndex ? (
          <Database className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
        )}
        <div className="text-xs sm:text-sm space-y-1">
          {title && <p className="font-semibold">{title}</p>}
          {message && <p className="opacity-90 leading-relaxed">{message}</p>}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center flex-shrink-0 ${
            isWarning
              ? 'bg-amber-800 hover:bg-amber-900 text-white'
              : 'bg-red-700 hover:bg-red-800 text-white'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
};

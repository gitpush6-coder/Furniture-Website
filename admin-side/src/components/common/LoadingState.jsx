import React from 'react';

export const LoadingState = ({ label = 'Loading dashboard overview...' }) => {
  return (
    <div className="space-y-6" role="status" aria-label={label}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl p-5 border border-gray-200/70 shadow-soft animate-pulse space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-28 bg-gray-200 rounded" />
              <div className="w-10 h-10 rounded-xl bg-gray-200" />
            </div>
            <div className="h-7 w-20 bg-gray-200 rounded" />
            <div className="h-3 w-40 bg-gray-100 rounded" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-gray-200/70 shadow-soft animate-pulse space-y-4">
          <div className="h-5 w-44 bg-gray-200 rounded" />
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-10 bg-gray-100 rounded-xl" />
          ))}
        </div>
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-200/70 shadow-soft animate-pulse space-y-4">
          <div className="h-5 w-36 bg-gray-200 rounded" />
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-9 bg-gray-100 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
};

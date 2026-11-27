import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({ page, totalPages, totalItems, pageSize, onPageChange }) => {
  if (totalItems === 0) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-gray-100 text-xs text-[#626262]">
      <span>
        Showing <strong className="text-[#244B3C]">{startItem}</strong>–
        <strong className="text-[#244B3C]">{endItem}</strong> of{' '}
        <strong className="text-[#244B3C]">{totalItems}</strong>
      </span>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-[#FAF9F6] disabled:opacity-40 inline-flex items-center gap-1 font-semibold text-[#244B3C]"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Prev</span>
        </button>

        <span className="px-2 font-medium text-[#244B3C]">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-[#FAF9F6] disabled:opacity-40 inline-flex items-center gap-1 font-semibold text-[#244B3C]"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

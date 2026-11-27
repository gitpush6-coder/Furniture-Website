import React from 'react';

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  Processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Shipped: 'bg-blue-50 text-blue-800 border-blue-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Refunded: 'bg-purple-50 text-purple-800 border-purple-200',
  'In Stock': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Out of Stock': 'bg-rose-50 text-rose-800 border-rose-200',
  Visible: 'bg-[#244B3C]/10 text-[#244B3C] border-[#244B3C]/20',
  Archived: 'bg-gray-100 text-gray-700 border-gray-200',
  Hidden: 'bg-gray-100 text-gray-700 border-gray-200',
  New: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Responded: 'bg-sky-50 text-sky-800 border-sky-200',
  Closed: 'bg-gray-100 text-gray-700 border-gray-200',
};

export const StatusBadge = ({ status }) => {
  const label = status || 'Unknown';
  const style = STATUS_STYLES[label] || 'bg-gray-100 text-gray-700 border-gray-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
};

import React from 'react';
import {
  Clock,
  CheckCircle2,
  Package,
  Truck,
  Home,
  XCircle,
  HelpCircle,
} from 'lucide-react';

/**
 * Reusable badge component for AP Furniture order statuses.
 * Handles known and unknown statuses gracefully with accessible styling.
 */
export const OrderStatusBadge = ({ status = 'Pending', size = 'normal' }) => {
  const normalized = (status || '').trim().toLowerCase();

  const sizeClasses =
    size === 'small'
      ? 'px-2.5 py-0.5 text-[11px] gap-1'
      : 'px-3.5 py-1 text-xs gap-1.5';

  switch (normalized) {
    case 'pending':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 shadow-xs ${sizeClasses}`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          <span>Pending</span>
        </span>
      );

    case 'confirmed':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-sky-50 text-sky-800 border border-sky-200/80 shadow-xs ${sizeClasses}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
          <span>Confirmed</span>
        </span>
      );

    case 'processing':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200/80 shadow-xs ${sizeClasses}`}
        >
          <Package className="w-3.5 h-3.5 text-indigo-600" />
          <span>Processing</span>
        </span>
      );

    case 'shipped':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-blue-50 text-blue-800 border border-blue-200/80 shadow-xs ${sizeClasses}`}
        >
          <Truck className="w-3.5 h-3.5 text-blue-600" />
          <span>Shipped</span>
        </span>
      );

    case 'delivered':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs ${sizeClasses}`}
        >
          <Home className="w-3.5 h-3.5 text-emerald-600" />
          <span>Delivered</span>
        </span>
      );

    case 'cancelled':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-rose-50 text-rose-800 border border-rose-200/80 shadow-xs ${sizeClasses}`}
        >
          <XCircle className="w-3.5 h-3.5 text-rose-600" />
          <span>Cancelled</span>
        </span>
      );

    default:
      // Unknown or custom status: render cleanly without crashing
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-gray-100 text-gray-800 border border-gray-200/80 shadow-xs ${sizeClasses}`}
        >
          <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
          <span>{status || 'Unknown'}</span>
        </span>
      );
  }
};

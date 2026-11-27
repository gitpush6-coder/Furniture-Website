import React from 'react';
import {
  Inbox,
  Clock,
  CheckCircle2,
  CheckCheck,
  HelpCircle,
} from 'lucide-react';

/**
 * Reusable badge component for AP Furniture customer inquiry statuses.
 * Covers New, In Progress, Responded, Closed, and graceful fallback states.
 */
export const MessageStatusBadge = ({ status = 'New', size = 'normal' }) => {
  const normalized = (status || '').trim().toLowerCase();

  const sizeClasses =
    size === 'small'
      ? 'px-2.5 py-0.5 text-[11px] gap-1'
      : 'px-3.5 py-1 text-xs gap-1.5';

  switch (normalized) {
    case 'new':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-sky-50 text-sky-800 border border-sky-200/80 shadow-xs ${sizeClasses}`}
        >
          <Inbox className="w-3.5 h-3.5 text-sky-600" />
          <span>New</span>
        </span>
      );

    case 'in progress':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 shadow-xs ${sizeClasses}`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          <span>In Progress</span>
        </span>
      );

    case 'responded':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs ${sizeClasses}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Responded</span>
        </span>
      );

    case 'closed':
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-gray-100 text-gray-800 border border-gray-300/80 shadow-xs ${sizeClasses}`}
        >
          <CheckCheck className="w-3.5 h-3.5 text-gray-600" />
          <span>Closed</span>
        </span>
      );

    default:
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

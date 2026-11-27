import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Database, AlertCircle } from 'lucide-react';

export const AdminStatCard = ({
  title,
  value,
  subtext,
  icon: Icon,
  status = 'ready',
  tone = 'primary',
  to,
}) => {
  const iconColors = {
    primary: 'bg-[#244B3C]/10 text-[#244B3C]',
    accent: 'bg-[#B99A62]/15 text-[#9E814E]',
    amber: 'bg-amber-50 text-amber-700',
    emerald: 'bg-emerald-50 text-emerald-700',
  };

  const isRestricted = status === 'permission-denied';
  const isIndexRequired = status === 'index-required';
  const isUnavailable = isRestricted || isIndexRequired || status !== 'ready';

  const cardContent = (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-soft flex flex-col justify-between gap-2.5 transition-colors hover:border-[#B99A62]/60 h-full">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#626262] block truncate">
            {title}
          </span>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {isUnavailable ? (
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg border ${
                  isRestricted || isIndexRequired
                    ? 'text-amber-800 bg-amber-50 border-amber-200/80'
                    : 'text-red-700 bg-red-50 border-red-200/80'
                }`}
              >
                {isRestricted ? (
                  <Lock className="w-3 h-3" />
                ) : isIndexRequired ? (
                  <Database className="w-3 h-3" />
                ) : (
                  <AlertCircle className="w-3 h-3" />
                )}
                <span>Unavailable</span>
              </span>
            ) : (
              <strong className="font-serif text-2xl sm:text-[26px] font-bold text-[#244B3C] leading-none">
                {value}
              </strong>
            )}
          </div>
        </div>

        {Icon && (
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              iconColors[tone] || iconColors.primary
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {subtext && (
        <p className="text-[11px] text-[#626262] pt-2 border-t border-gray-100 leading-snug">
          {subtext}
        </p>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full focus:outline-none">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
};

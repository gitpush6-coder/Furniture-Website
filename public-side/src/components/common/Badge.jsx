import React from 'react';

export const Badge = ({ children, variant = 'primary', className = '' }) => {
  const variants = {
    primary: 'bg-primary/10 text-primary border-primary/20',
    accent: 'bg-accent/15 text-accent-hover border-accent/30',
    gold: 'bg-amber-500/10 text-amber-800 border-amber-500/20',
    discount: 'bg-red-50 text-red-600 border-red-200',
    neutral: 'bg-secondary text-brandText border-secondary-dark/40',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider border ${variants[variant] || variants.primary} ${className}`}
    >
      {children}
    </span>
  );
};

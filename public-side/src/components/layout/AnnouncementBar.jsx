import React, { useState } from 'react';
import { X, Sparkles, Truck, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AnnouncementBar = () => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <aside aria-label="Special Offers" className="bg-primary text-secondary-light text-xs font-medium border-b border-primary-dark relative z-40 transition-all">
      <div className="container-custom py-2 flex items-center justify-between gap-4">
        {/* Left teaser - hidden on extra small */}
        <div className="hidden md:flex items-center gap-2 text-accent-light/90">
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>New Season Living Collection 2026</span>
        </div>

        {/* Center message */}
        <div className="flex-1 text-center flex items-center justify-center gap-2">
          <Truck className="w-3.5 h-3.5 text-accent flex-shrink-0" />
          <span>
            Complimentary White Glove Delivery on orders above ₹9,999.
          </span>
          <Link
            to="/shop"
            className="hidden sm:inline-flex items-center gap-1 text-accent hover:underline font-semibold ml-1"
          >
            Shop Now <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Right close button */}
        <button
          onClick={() => setIsVisible(false)}
          className="text-secondary/70 hover:text-white p-1 rounded transition-colors focus:outline-none focus:ring-1 focus:ring-accent"
          aria-label="Dismiss announcement"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};

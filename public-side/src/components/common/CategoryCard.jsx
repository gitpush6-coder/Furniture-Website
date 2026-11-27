import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export const CategoryCard = ({ category }) => {
  return (
    <Link
      to={`/shop?category=${category.id}`}
      className="group relative rounded-3xl overflow-hidden aspect-[4/3] sm:aspect-[16/11] bg-secondary-dark/30 shadow-soft hover:shadow-card transition-all duration-500 flex flex-col justify-end w-full"
    >
      {/* Category Image - absolute full fill with object-cover */}
      <img
        src={category.image}
        alt={`${category.name} collection - ${category.tagline}`}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-108"
      />

      {/* Gradient Overlay for high legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent transition-opacity group-hover:from-black/90 pointer-events-none" />

      {/* Content Container - pinned at bottom with consistent height/padding */}
      <div className="relative z-10 p-6 sm:p-7 flex flex-col justify-end text-white h-full">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-accent-light mb-1 block">
          {category.itemCount} Designs Available
        </span>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white group-hover:text-secondary-light transition-colors truncate">
              {category.name}
            </h3>
            <p className="text-xs text-white/80 truncate mt-1 font-light">
              {category.tagline}
            </p>
          </div>

          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-accent group-hover:text-white transition-all transform group-hover:scale-110 flex-shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
      </div>
    </Link>
  );
};

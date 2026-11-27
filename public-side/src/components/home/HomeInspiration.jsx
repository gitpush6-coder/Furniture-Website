import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Compass, Sparkles } from 'lucide-react';
import { ROOM_INSPIRATIONS } from '../../services/productService';

export const HomeInspiration = () => {
  return (
    <section className="section-padding bg-[#F6F4EE] border-t border-secondary-dark/30">
      <div className="container-custom">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
            <Compass className="w-4 h-4" />
            <span>Curated Room Sets & Lookbooks</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-3">
            Home Inspiration
          </h2>
          <p className="text-brandText-muted text-sm sm:text-base mt-3">
            Explore authentic spaces styled by leading interior architects. Get inspired by harmonious palettes, tactile textiles, and functional layouts.
          </p>
        </div>

        {/* Room Inspiration Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {ROOM_INSPIRATIONS.map((room) => (
            <div
              key={room.id}
              className="group bg-white rounded-3xl overflow-hidden shadow-soft hover:shadow-card transition-all duration-500 flex flex-col"
            >
              {/* Image with interactive badge */}
              <div className="relative aspect-[16/11] overflow-hidden bg-gray-100">
                <img
                  src={room.image}
                  alt={`${room.title} - ${room.tagline} (${room.location})`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-106"
                />

                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full text-[11px] font-semibold text-primary shadow-xs flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  <span>{room.productsCount} Matched Pieces</span>
                </div>
              </div>

              {/* Card Details */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-semibold text-brandText-muted">
                    {room.location}
                  </div>
                  <h3 className="font-serif text-xl font-bold text-brandText mt-1.5 group-hover:text-primary transition-colors">
                    {room.title}
                  </h3>
                  <p className="text-xs text-brandText-muted mt-2 leading-relaxed">
                    {room.tagline}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs text-brandText-muted italic">
                    Curated by {room.designer}
                  </span>

                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-accent transition-colors"
                  >
                    <span>Shop the Look</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

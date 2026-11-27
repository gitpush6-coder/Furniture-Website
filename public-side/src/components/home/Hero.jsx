import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Award, Compass } from 'lucide-react';

export const Hero = () => {
  return (
    <section className="relative overflow-hidden bg-[#FAF9F6] pt-8 pb-16 sm:pt-12 sm:pb-24 lg:pt-16 lg:pb-28">
      {/* Decorative Subtle Background Architecture Glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-secondary/50 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-accent/10 rounded-full blur-3xl -z-10 pointer-events-none" />

      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Content Column (7 cols on lg) */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-center lg:text-left">
            {/* Pill Tagline */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-secondary border border-accent/30 text-xs font-semibold text-primary shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>THE 2026 ARCHITECTURAL LIVING COLLECTION</span>
            </div>

            {/* Hero Heading - Exact requirement */}
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-primary tracking-tight leading-[1.12]">
              Make Every Space <br className="hidden sm:inline" />
              <span className="italic font-normal font-serif text-accent-hover">
                Feel Like Home
              </span>
            </h1>

            {/* Hero Description - Exact requirement */}
            <p className="text-base sm:text-lg md:text-xl text-brandText-muted max-w-2xl mx-auto lg:mx-0 leading-relaxed font-light">
              Discover thoughtfully designed furniture that brings comfort, elegance and
              functionality into your home.
            </p>

            {/* CTA Buttons - Exact requirement */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <Link
                to="/shop"
                className="w-full sm:w-auto btn-primary py-4 px-8 text-base shadow-soft hover:shadow-card flex items-center justify-center gap-2 group"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/categories"
                className="w-full sm:w-auto btn-secondary py-4 px-8 text-base flex items-center justify-center gap-2 hover:bg-secondary-dark/50"
              >
                <span>Explore Collections</span>
              </Link>
            </div>

            {/* Trust Micro-Metrics */}
            <div className="pt-6 border-t border-gray-200/60 grid grid-cols-3 gap-4 text-left max-w-lg mx-auto lg:mx-0">
              <div>
                <div className="font-serif text-xl sm:text-2xl font-bold text-primary">
                  100%
                </div>
                <div className="text-xs text-brandText-muted mt-0.5">
                  Solid Hardwoods
                </div>
              </div>
              <div>
                <div className="font-serif text-xl sm:text-2xl font-bold text-primary">
                  10-Yr
                </div>
                <div className="text-xs text-brandText-muted mt-0.5">
                  Frame Warranty
                </div>
              </div>
              <div>
                <div className="font-serif text-xl sm:text-2xl font-bold text-primary">
                  White Glove
                </div>
                <div className="text-xs text-brandText-muted mt-0.5">
                  Assembly & Care
                </div>
              </div>
            </div>
          </div>

          {/* Right Visual Composition Column (5 cols on lg) */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Main Architectural Hero Image */}
              <div className="relative rounded-3xl overflow-hidden shadow-elevated bg-[#EAE4D8] aspect-[4/5]">
                <img
                  src="/images/hero/hero-living-room.jpg"
                  alt="AP Furniture - Scandinavian living room sanctuary featuring Aura Modular Sectional and solid timber coffee table"
                  loading="eager"
                  className="w-full h-full object-cover object-center transform hover:scale-102 transition-transform duration-700"
                />

                {/* Gradient vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                {/* Floating Product Tag (IKEA-inspired interactive room pin) */}
                <Link
                  to="/shop?category=living-room"
                  className="absolute bottom-6 left-6 right-6 p-4 rounded-2xl bg-white/95 backdrop-blur-md shadow-card border border-white/50 flex items-center justify-between group hover:bg-white transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-primary flex-shrink-0">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
                        Featured Sanctuary Room
                      </h4>
                      <p className="text-sm font-bold text-primary group-hover:text-primary-light">
                        Aura Modular Sectional in Mist
                      </p>
                    </div>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-primary text-secondary-light flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                    →
                  </span>
                </Link>
              </div>

              {/* Floating Architectural Badge */}
              <div className="hidden sm:flex absolute -top-5 -left-5 bg-white p-3.5 rounded-2xl shadow-card border border-gray-100 items-center gap-3 animate-bounce-subtle">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-brandText-muted">
                    Design Recognition
                  </p>
                  <p className="text-xs font-bold text-brandText">
                    National Living Craft 2026
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

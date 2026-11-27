import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Calendar, ArrowRight } from 'lucide-react';

export const PromoBanner = () => {
  return (
    <section className="py-12 sm:py-16 bg-[#FAF9F6]">
      <div className="container-custom">
        <div className="relative rounded-3xl overflow-hidden bg-primary text-secondary-light shadow-elevated">
          {/* Subtle Decorative Elements */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-accent/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-96 h-96 bg-primary-dark rounded-full blur-3xl pointer-events-none" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
            {/* Left Content */}
            <div className="p-8 sm:p-12 lg:p-16 lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-accent/40 text-xs font-semibold text-accent-light">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <span>LIMITED DESIGN PRIVILEGE</span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                Complimentary 1-on-1 <br className="hidden sm:inline" />
                Interior Architecture Consultation
              </h2>

              <p className="text-secondary/80 text-sm sm:text-base leading-relaxed max-w-xl font-light">
                Bring your floor plan to our studio or connect virtually with our senior interior architects.
                We curate finishes, 3D space layouts, and custom bespoke wood selections tailored to your sanctuary.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <Link
                  to="/contact"
                  className="btn-accent py-4 px-8 text-sm flex items-center justify-center gap-2 shadow-soft hover:shadow-card group"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Reserve Your Consultation</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/shop"
                  className="px-8 py-4 rounded-full border border-secondary/40 text-secondary hover:bg-white/10 text-sm font-semibold transition-colors text-center"
                >
                  Order Wood Swatches
                </Link>
              </div>

              <div className="pt-4 flex items-center gap-6 text-xs text-secondary/60">
                <span>✓ Zero Obligation</span>
                <span>✓ 3D Virtual Layout</span>
                <span>✓ Free Swatch Kit</span>
              </div>
            </div>

            {/* Right Architectural Preview */}
            <div className="lg:col-span-5 h-80 lg:h-full relative min-h-[360px]">
              <img
                src="/images/promo/promo-studio-consultation.jpg"
                alt="AP Furniture Interior Architecture Studio and bespoke consultation lounge"
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-primary via-primary/30 to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

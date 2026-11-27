import React, { useEffect } from 'react';
import { ShieldCheck, Leaf, Award, Heart, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPage = () => {
  useEffect(() => {
    document.title = 'About AP Furniture | Heritage Joinery & Modern Living';
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-12 sm:py-16">
      <div className="container-custom">
        {/* Hero Section */}
        <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-20">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Our Purpose & Heritage
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-primary mt-3 leading-tight">
            Furniture Built for Life, <br />
            Crafted for Generations.
          </h1>
          <p className="text-brandText-muted text-base sm:text-lg mt-4 leading-relaxed font-light">
            Founded with an uncompromising belief that home spaces should foster calm, connection, and restorative peace.
            We blend architectural simplicity with generational hardwood craft.
          </p>
        </div>

        {/* Visual Story Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center mb-20">
          <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-gray-100 shadow-elevated">
            <img
              src="/images/about/about-master-craftsman.jpg"
              alt="AP master woodworker hand-planing solid white oak timber at artisan joinery workbench"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Master Craftsmanship
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
              Where Ancient Joinery Meets Contemporary Ergonomics
            </h2>
            <p className="text-sm text-brandText-muted leading-relaxed">
              We reject the planned obsolescence of flat-pack disposable furniture. At AP Furniture, every structural connection uses interlocking mortise-and-tenon joints, kiln-dried timber frames, and multi-step hand oil rubdowns that celebrate natural grain rather than concealing it.
            </p>
            <p className="text-sm text-brandText-muted leading-relaxed">
              Our master artisans in Rajasthan and Bengaluru bring decades of generational knowledge, hand-planing edges so they feel gentle to human touch, and selecting wood grain patterns that harmonize with modern architectural spaces.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-soft">
                <span className="font-serif text-2xl font-bold text-primary">100%</span>
                <p className="text-xs text-brandText-muted mt-1">Kiln-Dried Hardwood</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-soft">
                <span className="font-serif text-2xl font-bold text-primary">0-VOC</span>
                <p className="text-xs text-brandText-muted mt-1">Natural Wax Oil Finishes</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sustainability Manifesto */}
        <div className="rounded-3xl bg-primary text-secondary-light p-8 sm:p-14 shadow-elevated mb-20 relative overflow-hidden">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-xs font-semibold text-accent-light mb-4">
              <Leaf className="w-3.5 h-3.5 text-accent" />
              <span>OUR SUSTAINABILITY COMMITMENT</span>
            </div>
            <h3 className="font-serif text-3xl sm:text-4xl font-bold text-white leading-tight">
              Honoring the Forest That Shelters Us
            </h3>
            <p className="text-secondary/80 text-sm sm:text-base mt-4 leading-relaxed font-light">
              For every dining table or bedframe created, AP Furniture plants five native hardwood saplings through certified afforestation cooperatives in the Western Ghats. We ensure that our footprint enriches ecosystems rather than depleting them.
            </p>

            <div className="mt-8 flex flex-wrap gap-4 text-xs">
              <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
                <CheckCircle2 className="w-4 h-4 text-accent" />
                <span>FSC-Certified Timbers</span>
              </div>
              <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
                <CheckCircle2 className="w-4 h-4 text-accent" />
                <span>Zero Single-Use Plastic Packaging</span>
              </div>
              <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
                <CheckCircle2 className="w-4 h-4 text-accent" />
                <span>Recyclable Cotton Padding</span>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center max-w-xl mx-auto py-8">
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
            Experience AP Craftsmanship in Person
          </h3>
          <p className="text-sm text-brandText-muted mt-2">
            Visit our flagship design studios to touch the wood grains, test seating depths, and meet our interior designers.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <Link to="/contact" className="btn-primary py-3.5 px-8">
              Locate an Experience Studio
            </Link>
            <Link to="/shop" className="btn-outline py-3.5 px-8">
              Explore Collection
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};
